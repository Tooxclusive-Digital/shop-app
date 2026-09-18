import { View, Text, StyleSheet } from "react-native";
import { useMemo, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { usePersistedState } from "@/features/analytics/core/hooks/use-persisted-state";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import {
  DateRangeSelector,
  presetToRange,
  type DatePreset,
} from "@/shared/ui/date-range-selector";
import type { CompareMode } from "@/features/analytics/extended/types/extended-analytics.type";
import { Colors } from "@/shared/constants/colors";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
import { useHomeAnalytics } from "@/features/analytics/commerce/hooks/use-home-analytics";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { PlanGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { NewVsReturning } from "@/features/analytics/extended/ui/new-vs-returning";
import { ConversionFunnelCard } from "@/features/analytics/web/ui/conversion-funnel-card";
import { TrafficSourcesCard } from "@/features/analytics/web/ui/traffic-sources-card";
import {
  useConversionFunnel,
  useTrafficSources,
} from "@/features/analytics/web/hooks/use-web-insights";
import { useDashboardOverview } from "@/features/analytics/web/hooks/use-dashboard-overview";
import { WebsiteOverviewCards } from "@/features/analytics/web/ui/website-overview-cards";
import { GrossSalesCards } from "@/features/analytics/commerce/ui/gross-sales-cards";
import { RecentOrdersCard } from "@/features/analytics/commerce/ui/recent-orders-card";
import { LatestPaymentsCard } from "@/features/analytics/commerce/ui/latest-payments-card";
import { TopProductsCard } from "@/features/analytics/commerce/ui/top-products-card";
import { SalesChart } from "@/features/analytics/extended/ui/sales-chart";
import { SalesCards } from "@/features/analytics/extended/ui/sales-cards";
import { ChannelBreakdown } from "@/features/analytics/extended/ui/channel-breakdown";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

type AnalyticsSection =
  | "sales"
  | "website"
  | "products"
  | "customers"
  | "fulfillment";

export default function AnalyticsScreen() {
  return (
    <PermissionScreenGate anyOf={["analytics.read"]} name="Analytics">
      <AnalyticsScreenContent />
    </PermissionScreenGate>
  );
}

function AnalyticsScreenContent() {
  const contentWidth = useContentWidth();
  const tabBarHeight = useTabBarHeight();
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const canViewSales = permissions.includes("analytics.read");

  const SECTIONS: { label: string; value: AnalyticsSection }[] = [
    ...(canViewSales
      ? [{ label: "Sales", value: "sales" as AnalyticsSection }]
      : []),
    { label: "Website", value: "website" },
    { label: "Products", value: "products" },
    { label: "Customers", value: "customers" },
    { label: "Fulfillment", value: "fulfillment" },
  ];

  const [activeSection, setActiveSection] = useState<AnalyticsSection>(
    canViewSales ? "sales" : "website",
  );
  // Fetch a section's data the first time it's opened, then keep it enabled
  // — switching tabs after that is instant from cache instead of an
  // unconditional fetch-everything-on-mount that made the first load slow.
  const [visitedSections, setVisitedSections] = useState<
    Set<AnalyticsSection>
  >(() => new Set([activeSection]));

  const handleSectionChange = (section: AnalyticsSection) => {
    setActiveSection(section);
    setVisitedSections((prev) =>
      prev.has(section) ? prev : new Set(prev).add(section),
    );
  };

  const wantsHomeAnalytics =
    visitedSections.has("sales") ||
    visitedSections.has("products") ||
    visitedSections.has("customers") ||
    visitedSections.has("fulfillment");
  const wantsWebsiteData = visitedSections.has("website");

  const [datePreset, setDatePreset] = usePersistedState<DatePreset>(
    "analytics:date-preset",
    "30d",
  );
  const [compareMode, setCompareMode] = usePersistedState<CompareMode>(
    "analytics:compare-mode",
    "mom",
  );

  const dateRange = useMemo(() => presetToRange(datePreset), [datePreset]);

  const funnel = useConversionFunnel({
    from: dateRange.from,
    to: dateRange.to,
    storeId: activeStoreId,
    enabled: wantsWebsiteData,
  });
  const sources = useTrafficSources({
    from: dateRange.from,
    to: dateRange.to,
    storeId: activeStoreId,
    enabled: wantsWebsiteData,
  });
  const websiteOverview = useDashboardOverview({
    from: dateRange.from,
    to: dateRange.to,
    storeId: activeStoreId,
    enabled: wantsWebsiteData,
  });

  const { data, isLoading } = useHomeAnalytics({
    from: dateRange.from,
    to: dateRange.to,
    storeId: activeStoreId,
    salesPreset: "30d",
    compareMode,
    bucket: "day",
    enabled: wantsHomeAnalytics,
  });

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader title="Analytics" />

      <KeyboardAwareScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: tabBarHeight },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.tabsWrapper}>
          <SegmentedTabs
            tabs={SECTIONS}
            value={activeSection}
            onChange={handleSectionChange}
            scrollable
          />
        </View>

        <View style={styles.rangeRow}>
          <DateRangeSelector
            preset={datePreset}
            compareMode={compareMode as CompareMode}
            onPresetChange={setDatePreset}
            onCompareModeChange={setCompareMode}
          />
          <Text style={styles.rangeHint}>Tap to change range</Text>
        </View>

        {/* Sales */}
        {activeSection === "sales" && canViewSales && (
          <View style={styles.tabContent}>
            <View>
              <Text style={styles.sectionLabel}>Orders</Text>
              <GrossSalesCards data={data?.grossCards} isLoading={isLoading} />
            </View>
            <View>
              <Text style={styles.sectionLabel}>Refunds</Text>
              <SalesCards
                data={data?.salesCards}
                isLoading={isLoading}
                metricKeys={["refunds", "refundRate"]}
              />
            </View>
            <SalesChart />
            <ChannelBreakdown />
            <LatestPaymentsCard
              rows={data?.latestPayments}
              isLoading={isLoading}
            />
            <RecentOrdersCard rows={data?.recentOrders} isLoading={isLoading} />
            <TopProductsCard rows={data?.topProducts} isLoading={isLoading} />
          </View>
        )}

        {/* Website */}
        {activeSection === "website" && (
          <View style={styles.tabContent}>
            <WebsiteOverviewCards
              data={websiteOverview.data}
              isLoading={websiteOverview.isLoading}
            />
            <PlanGate feature="analyticsDeep">
              <ConversionFunnelCard
                data={funnel.data}
                isLoading={funnel.isLoading}
              />
              <TrafficSourcesCard
                data={sources.data}
                isLoading={sources.isLoading}
              />
            </PlanGate>
          </View>
        )}

        {/* Products */}
        {activeSection === "products" && (
          <View style={styles.tabContent}>
            <PlanGate feature="analyticsDeep">
              <SectionHeader
                title="ABC Classification"
                subtitle="A = top 70% revenue · B = next 20% · C = bottom 10%"
              />
              {isLoading ? (
                <SkeletonList />
              ) : !data?.abcClassification?.length ? (
                <EmptyState text="No product data for this period." />
              ) : (
                <View style={styles.table}>
                  {data.abcClassification.slice(0, 20).map((r, i) => (
                    <View key={`${r.productId}-${i}`} style={styles.tableRow}>
                      <View
                        style={[
                          styles.tierBadge,
                          {
                            backgroundColor:
                              r.tier === "A"
                                ? "#dcfce7"
                                : r.tier === "B"
                                  ? "#fef9c3"
                                  : "#fee2e2",
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.tierText,
                            {
                              color:
                                r.tier === "A"
                                  ? "#16a34a"
                                  : r.tier === "B"
                                    ? "#ca8a04"
                                    : "#dc2626",
                            },
                          ]}
                        >
                          {r.tier}
                        </Text>
                      </View>
                      <View style={styles.tableCell}>
                        <Text style={styles.tableName} numberOfLines={1}>
                          {r.productName ?? "—"}
                        </Text>
                        {r.variantTitle && (
                          <Text style={styles.tableSubtext}>
                            {r.variantTitle}
                          </Text>
                        )}
                      </View>
                      <Text style={styles.tableValue}>
                        {(r.revenueShare * 100).toFixed(1)}%
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              <SectionHeader
                title="Sell-Through Rate"
                subtitle="Units sold ÷ total available"
              />
              {isLoading ? (
                <SkeletonList />
              ) : !data?.sellThrough?.length ? (
                <EmptyState text="No inventory data for this period." />
              ) : (
                <View style={styles.table}>
                  {data.sellThrough.slice(0, 20).map((r, i) => {
                    const pct = Math.min(r.sellThroughRate * 100, 100);
                    const color =
                      pct >= 70 ? "#16a34a" : pct >= 40 ? "#d97706" : "#dc2626";
                    return (
                      <View key={`${r.variantId}-${i}`} style={styles.tableRow}>
                        <View style={styles.tableCell}>
                          <Text style={styles.tableName} numberOfLines={1}>
                            {r.productName ?? "—"}
                          </Text>
                          {r.sku && (
                            <Text style={styles.tableSubtext}>{r.sku}</Text>
                          )}
                        </View>
                        <View style={styles.barContainer}>
                          <View style={styles.barTrack}>
                            <View
                              style={[
                                styles.barFill,
                                { width: `${pct}%`, backgroundColor: color },
                              ]}
                            />
                          </View>
                          <Text style={[styles.barLabel, { color }]}>
                            {pct.toFixed(0)}%
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </PlanGate>
          </View>
        )}

        {/* Customers */}
        {activeSection === "customers" && (
          <View style={styles.tabContent}>
            <SectionHeader
              title="New vs Returning"
              subtitle="Customer acquisition and retention"
            />
            <PlanGate feature="analyticsDeep">
              <NewVsReturning
                data={data?.newVsReturning}
                isLoading={isLoading}
              />
            </PlanGate>
          </View>
        )}

        {/* Fulfillment */}
        {activeSection === "fulfillment" && (
          <View style={styles.tabContent}>
            <SectionHeader
              title="Fulfillment Performance"
              subtitle="Based on time between order placed and fulfilled"
            />
            <PlanGate feature="analyticsDeep">
              {isLoading ? (
                <SkeletonList />
              ) : !data?.fulfillment ? (
                <EmptyState text="No fulfillment data for this period." />
              ) : (
                <View style={styles.statsGrid}>
                  {[
                    {
                      label: "Avg Fulfillment Time",
                      value:
                        data.fulfillment.avgFulfillmentHours.current < 24
                          ? `${data.fulfillment.avgFulfillmentHours.current.toFixed(1)}h`
                          : `${(data.fulfillment.avgFulfillmentHours.current / 24).toFixed(1)}d`,
                    },
                    {
                      label: "On-Time Rate",
                      value: `${(data.fulfillment.onTimeRate.current * 100).toFixed(1)}%`,
                    },
                    {
                      label: "Orders Fulfilled",
                      value: new Intl.NumberFormat().format(
                        data.fulfillment.totalFulfilled.current,
                      ),
                    },
                  ].map((s) => (
                    <View key={s.label} style={styles.statCard}>
                      <Text style={styles.statLabel}>{s.label}</Text>
                      <Text style={styles.statValue}>{s.value}</Text>
                    </View>
                  ))}
                </View>
              )}
            </PlanGate>
          </View>
        )}

        <View style={styles.bottomPad} />
      </KeyboardAwareScrollView>
      </View>
    </SafeAreaView>
  );
}

function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionSubtitle}>{subtitle}</Text>
    </View>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

function SkeletonList() {
  return (
    <View style={{ gap: 8, paddingHorizontal: 16 }}>
      {Array.from({ length: 4 }).map((_, i) => (
        <View key={i} style={styles.skeletonRow} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { paddingTop: 8, gap: 16 },
  tabsWrapper: { paddingHorizontal: 16 },
  tabContent: { gap: 16 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  sectionHeader: { paddingHorizontal: 16, gap: 2 },
  sectionTitle: { fontSize: 14, fontWeight: "600", color: "#1a1a2e" },
  sectionSubtitle: { fontSize: 12, color: "#8888a0" },
  table: {
    marginHorizontal: 12,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e2ef",
    overflow: "hidden",
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f4f4f8",
    gap: 10,
  },
  tableCell: { flex: 1, minWidth: 0 },
  tableName: { fontSize: 13, fontWeight: "500", color: "#1a1a2e" },
  tableSubtext: { fontSize: 11, color: "#8888a0" },
  tableValue: { fontSize: 13, fontWeight: "600", color: "#1a1a2e" },
  tierBadge: {
    width: 24,
    height: 24,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  tierText: { fontSize: 11, fontWeight: "600" },
  barContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    width: 100,
  },
  barTrack: {
    flex: 1,
    height: 6,
    backgroundColor: "#f4f4f8",
    borderRadius: 3,
    overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: 3 },
  barLabel: {
    fontSize: 11,
    fontWeight: "600",
    width: 30,
    textAlign: "right",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    gap: 10,
  },
  statCard: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e2ef",
    padding: 14,
    gap: 6,
  },
  statLabel: { fontSize: 11, color: "#8888a0", fontWeight: "500" },
  statValue: { fontSize: 20, fontWeight: "600", color: "#1a1a2e" },
  empty: { paddingHorizontal: 16, paddingVertical: 20 },
  emptyText: { fontSize: 13, color: "#8888a0" },
  skeletonRow: { height: 44, backgroundColor: "#f4f4f8", borderRadius: 10 },
  bottomPad: { height: 20 },
  rangeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  rangeHint: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.foreground,
  },
});
