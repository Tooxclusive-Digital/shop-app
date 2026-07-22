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
import { SalesCards } from "@/features/analytics/extended/ui/sales-cards";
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
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { useDashboardOverview } from "@/features/analytics/web/hooks/use-dashboard-overview";
import { WebsiteOverviewCards } from "@/features/analytics/web/ui/website-overview-cards";
import { QuickActions } from "@/features/analytics/commerce/ui/quick-actions";
import { PlanStatusBanner } from "@/features/subscriptions/ui/plan-status-banner";
import { OnboardingChecklist } from "@/features/onboarding/ui/onboarding-checklist";
import { PendingDispatchesBanner } from "@/features/inventory/dispatches/ui/pending-dispatches-banner";
import { LowStockStrip } from "@/features/inventory/core/ui/low-stock-strip";
import { UnlockInsightsBanner } from "@/features/subscriptions/ui/unlock-insights-banner";
import { TipsCarousel } from "@/features/content/ui/tips-carousel";
import { ZuriIntroBanner } from "@/features/zuri/ui/zuri-intro-banner";
import { StoreLinkRow } from "@/features/storefront/ui/store-link-row";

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

  const { data, isLoading, refetch } = useHomeAnalytics({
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

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  return (
    <View style={styles.container}>
      <HeaderWash />

      <Header transparent />

      <View style={styles.storeLinkWrap}>
        <StoreLinkRow />
      </View>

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
        <View style={styles.rangeRow}>
          <DateRangeSelector
            preset={datePreset}
            compareMode={compareMode as CompareMode}
            onPresetChange={setDatePreset}
            onCompareModeChange={setCompareMode}
          />
        </View>

        <View style={styles.tabContent}>
          {canViewSales && (
            <View>
              <Text style={styles.sectionLabel}>Revenue</Text>
              <SalesCards
                data={data?.salesCards}
                isLoading={isLoading}
                metricKeys={["grossSales", "netSales", "avgOrder", "discounts"]}
              />
            </View>
          )}

          <View>
            <Text style={styles.sectionLabel}>Website</Text>
            <WebsiteOverviewCards
              data={websiteOverview.data}
              isLoading={websiteOverview.isLoading}
              metricKeys={["pageViews", "visits"]}
            />
          </View>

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
  storeLinkWrap: { paddingHorizontal: 6 },
  content: { paddingTop: 0, gap: 14 },
  topBanners: { gap: 12 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    paddingHorizontal: 16,
    marginBottom: 4,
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
