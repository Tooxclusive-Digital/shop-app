import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
} from "react-native";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { useState, useCallback, useMemo } from "react";
import { Header } from "@/shared/ui/header";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { usePersistedState } from "@/features/analytics/core/hooks/use-persisted-state";
import {
  presetToRange,
  DateRangeSelector,
  type DatePreset,
} from "@/shared/ui/date-range-selector";
import { Colors } from "@/shared/constants/colors";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
import { useContentWidth } from "@/shared/ui/content-container";
import {
  useHomeSummary,
  useLowStockCount,
} from "@/features/analytics/home/hooks/use-home-summary";
import { HomeSummaryCards } from "@/features/analytics/home/ui/home-summary-cards";
import {
  HomeNeedsYou,
  commerceNeedsYou,
  needsYouFor,
} from "@/features/analytics/home/ui/home-needs-you";
import { PlanStatusBanner } from "@/features/subscriptions/ui/plan-status-banner";
import { OnboardingChecklist } from "@/features/onboarding/ui/onboarding-checklist";
import { DoMoreCards } from "@/features/analytics/home/ui/do-more-cards";
import { HomeBookings } from "@/features/booking/appointments/ui/home-bookings";
import { SectionHeading } from "@/shared/ui/section-heading";
import { EmptyState } from "@/shared/ui/empty-state";
import { openAdminWeb } from "@/features/notifications/lib/web-only-link";
import { useGetProfile } from "@/features/settings/profile/hooks/use-profile";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useOrderCountsForTabs } from "@/features/orders/hooks/use-order-counts";
import {
  usePlanFeature,
  useBookingsEnabled,
} from "@/features/subscriptions/hooks/use-plan-feature";

function greeting(name?: string | null) {
  const hour = new Date().getHours();
  const part =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return name ? `${part}, ${name}` : part;
}

// Home tab: everyone lands here whatever their role, so it can't be
// blocked outright. What's on it depends on the role, as on the admin's
// Overview: the sales figures need analytics.read, Marketing gets the
// website figures alone, everyone else no figures at all, and the Needs
// you rows follow the role. /api/dashboard/home-summary leaves out what a
// role can't see, so nothing here relies on the app hiding it.
//
// Redesign (2026-11-06): a plain white page. Greeting, the summary card
// (one of two places the blue card stays), what's waiting on the
// merchant as rows, and setup progress as one row. A store that takes
// bookings gets its bookings here instead, and nothing about stock.
export default function HomeScreen() {
  const tabBarHeight = useTabBarHeight();
  const contentWidth = useContentWidth();
  const { activeStoreId, currentLocation } = useStoreScope();
  const [refreshing, setRefreshing] = useState(false);
  const { data: profile } = useGetProfile();
  const { permissions, session } = useAuthPermissions();
  const role = session?.user?.role;

  // Same condition the tab bar uses (see (tabs)/_layout.tsx), so the two
  // agree about what kind of business this is.
  const { hasAccess: hasBookings } = usePlanFeature("bookings");
  const { bookingsEnabled } = useBookingsEnabled();
  const isBookingsStore = hasBookings && bookingsEnabled;
  const { hasAccess: canUseDispatch } = usePlanFeature("dispatch");

  const [datePreset, setDatePreset] = usePersistedState<DatePreset>(
    "analytics:date-preset",
    "30d",
  );

  const dateRange = useMemo(() => presetToRange(datePreset), [datePreset]);

  const {
    data: summary,
    isLoading: summaryLoading,
    refetch: refetchSummary,
  } = useHomeSummary({
    from: dateRange.from,
    to: dateRange.to,
    storeId: activeStoreId,
  });

  const seesSales = permissions.includes("analytics.read");
  // Marketing: the backend sends the website figures, not the sales ones.
  const seesTraffic = seesSales || summary?.visits !== undefined;

  const canReadOrders = permissions.includes("orders.read");
  // A rider (Logistics Officer) works deliveries only, and deliveries are
  // run on the web (2026-12-10): the app has nothing else for them.
  const deliveriesOnly =
    permissions.includes("deliveries.read") && !canReadOrders;
  const counts = useOrderCountsForTabs(
    activeStoreId,
    !isBookingsStore && canReadOrders,
  );
  // Stock is no concern of a store that only takes bookings.
  const seesLowStock = !isBookingsStore && permissions.includes("inventory.read");
  const lowStockCount = useLowStockCount(
    activeStoreId,
    currentLocation?.id,
    seesLowStock,
  );
  const needsYou = needsYouFor(
    commerceNeedsYou(counts, summary, lowStockCount),
    role,
    {
      "on-hold": canReadOrders,
      "to-fulfil": canReadOrders,
      dispatch:
        canUseDispatch && permissions.includes("inventory.dispatches.read"),
      quotes: permissions.includes("quotes.read"),
      "low-stock": seesLowStock,
    },
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetchSummary();
    setRefreshing(false);
  }, [refetchSummary]);

  return (
    <View style={styles.container}>
      <Header />

      <KeyboardAwareScrollView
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
        <Text style={styles.greeting} accessibilityRole="header">
          {greeting(profile?.first_name)}
        </Text>

        <PlanStatusBanner />

        {deliveriesOnly && (
          <EmptyState
            icon="truck"
            title="Your deliveries are on the web"
            description="Open SalesCenta in your phone's browser to see the deliveries given to you and confirm each one."
            primaryAction={{
              label: "Open deliveries",
              onPress: () => openAdminWeb("/deliveries"),
            }}
          />
        )}

        {/* No figures for this role, so no card and no date range. */}
        {seesTraffic && (
          <View style={styles.overview}>
            <SectionHeading
              title="Overview"
              right={
                <DateRangeSelector
                  preset={datePreset}
                  onPresetChange={setDatePreset}
                  hideCompareMode
                />
              }
              style={styles.overviewHeading}
            />
            <HomeSummaryCards
              data={summary}
              isLoading={summaryLoading}
              forBookings={isBookingsStore}
              showSales={seesSales}
            />
          </View>
        )}

        {isBookingsStore ? (
          <HomeBookings />
        ) : (
          <HomeNeedsYou items={needsYou} />
        )}

        {/* Setup is the owner's to finish, as on the admin. */}
        {role === "owner" && <OnboardingChecklist />}

        {/* As the web's Home since 2026-12-09, in place of the tips. */}
        {!deliveriesOnly && (
          <DoMoreCards storeId={activeStoreId} permissions={permissions} />
        )}
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { paddingTop: 4, gap: 28 },
  greeting: {
    paddingHorizontal: 16,
    marginTop: 14,
    fontSize: 20,
    fontWeight: "600",
    letterSpacing: -0.2,
    color: Colors.foreground,
  },
  overview: { gap: 12 },
  overviewHeading: { paddingHorizontal: 16 },
});
