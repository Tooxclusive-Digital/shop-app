import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
} from "react-native";
import { useState, useCallback, useMemo } from "react";
import { Header } from "@/shared/ui/header";
import { HeaderWash } from "@/shared/ui/header-wash";
import {
  SalesCards,
  hasSalesData,
} from "@/features/analytics/extended/ui/sales-cards";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { usePersistedState } from "@/features/analytics/core/hooks/use-persisted-state";
import type { CompareMode } from "@/features/analytics/extended/types/extended-analytics.type";
import {
  DateRangeSelector,
  presetToRange,
  type DatePreset,
} from "@/shared/ui/date-range-selector";
import { Colors } from "@/shared/constants/colors";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
import { useHomeAnalytics } from "@/features/analytics/commerce/hooks/use-home-analytics";
import { InvoicesStatusCard } from "@/features/analytics/commerce/ui/invoices-status-card";
import { usePlanFeature } from "@/features/subscriptions/hooks/use-plan-feature";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { useDashboardOverview } from "@/features/analytics/web/hooks/use-dashboard-overview";
import {
  WebsiteOverviewCards,
  hasWebsiteData,
} from "@/features/analytics/web/ui/website-overview-cards";
import { QuickActions } from "@/features/analytics/commerce/ui/quick-actions";
import { PlanStatusBanner } from "@/features/subscriptions/ui/plan-status-banner";
import { OnboardingChecklist } from "@/features/onboarding/ui/onboarding-checklist";
import { PendingDispatchesBanner } from "@/features/inventory/dispatches/ui/pending-dispatches-banner";
import { LowStockStrip } from "@/features/inventory/core/ui/low-stock-strip";
import { UnlockInsightsBanner } from "@/features/subscriptions/ui/unlock-insights-banner";
import { TipsCarousel } from "@/features/content/ui/tips-carousel";
import { ZuriIntroBanner } from "@/features/zuri/ui/zuri-intro-banner";

// Home tab — everyone lands here regardless of role, so it can't be
// blocked outright. Roles with analytics.read (owner/manager) see a
// Revenue stat-card grid on top, same as admin web's dashboard. Every
// role (including owner/manager) also sees the Website stat grid below
// it. A soft brand-color wash sits behind the header down through the
// stat cards — the header renders transparent over it. Deeper reporting
// (channel breakdown, payments, orders, top products, product/customer/
// fulfillment analytics) lives on the separate Analytics screen.
export default function HomeScreen() {
  const tabBarHeight = useTabBarHeight();
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const canViewSales = permissions.includes("analytics.read");
  // Admin web's InvoicesStatusChart only checks analytics.read (via the
  // endpoint) + the invoicing plan feature. This app additionally gates on
  // billing.invoices.read, matching how the Invoices screen itself is
  // gated in the More menu — this card surfaces the same invoice data.
  const canViewInvoices = permissions.includes("billing.invoices.read");
  const { hasAccess: hasInvoicing } = usePlanFeature("invoicing");
  const [refreshing, setRefreshing] = useState(false);

  const [datePreset, setDatePreset] = usePersistedState<DatePreset>(
    "analytics:date-preset",
    "30d",
  );
  const [compareMode, setCompareMode] = usePersistedState<CompareMode>(
    "analytics:compare-mode",
    "mom",
  );

  const dateRange = useMemo(() => presetToRange(datePreset), [datePreset]);

  const { data, isLoading, isError, refetch } = useHomeAnalytics({
    from: dateRange.from,
    to: dateRange.to,
    storeId: activeStoreId,
    salesPreset: "30d",
    compareMode,
    bucket: "day",
  });

  const websiteOverview = useDashboardOverview({
    from: dateRange.from,
    to: dateRange.to,
    storeId: activeStoreId,
  });

  // The range selector only earns its place if something below it responds
  // to the range. Each section stays mounted while loading or erroring so
  // those states remain reachable.
  const showRevenue =
    canViewSales && (isLoading || isError || hasSalesData(data?.salesCards));
  const showWebsite =
    websiteOverview.isLoading ||
    websiteOverview.isError ||
    hasWebsiteData(websiteOverview.data);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  return (
    <View style={styles.container}>
      <HeaderWash />

      <Header transparent />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: tabBarHeight },
          contentWidth,
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        <View style={styles.topBanners}>
          <PlanStatusBanner />
          <OnboardingChecklist />
        </View>

        {/* Date range row */}
        {(showRevenue || showWebsite) && (
          <View style={styles.rangeRow}>
            <DateRangeSelector
              preset={datePreset}
              compareMode={compareMode as CompareMode}
              onPresetChange={setDatePreset}
              onCompareModeChange={setCompareMode}
            />
          </View>
        )}

        <View style={styles.tabContent}>
          {/* Section drops out entirely when there's nothing to show — the
              heading would otherwise sit above empty space. Kept while
              loading or erroring so those states still surface. */}
          {showRevenue && (
            <View>
              <Text style={styles.sectionLabel}>Revenue</Text>
              <SalesCards
                data={data?.salesCards}
                isLoading={isLoading}
                isError={isError}
                onRetry={refetch}
                metricKeys={["grossSales", "netSales", "avgOrder", "discounts"]}
              />
            </View>
          )}

          {showWebsite && (
            <View>
              <Text style={styles.sectionLabel}>Website</Text>
              <WebsiteOverviewCards
                data={websiteOverview.data}
                isLoading={websiteOverview.isLoading}
                isError={websiteOverview.isError}
                onRetry={websiteOverview.refetch}
                metricKeys={["pageViews", "visits"]}
              />
            </View>
          )}

          {canViewSales && canViewInvoices && hasInvoicing && (
            <InvoicesStatusCard
              summary={data?.invoiceSummary}
              isLoading={isLoading}
            />
          )}

          <UnlockInsightsBanner />

          <QuickActions />

          <ZuriIntroBanner />

          <PendingDispatchesBanner />
          <LowStockStrip />

          <TipsCarousel />
        </View>

        <View style={styles.bottomPad} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { paddingTop: 0, gap: 14 },
  topBanners: { gap: 12 },
  // Uppercase + tracking so these read as group headers rather than
  // competing with the card titles underneath them.
  sectionLabel: {
    fontSize: 11,
    fontWeight: "500",
    color: Colors.foregroundMuted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  tabContent: { gap: 20 },
  bottomPad: { height: 20 },
  rangeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    paddingHorizontal: 16,
  },
});
