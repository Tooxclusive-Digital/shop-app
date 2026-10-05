import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
} from "react-native";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { useState, useCallback, useMemo } from "react";
import { Header } from "@/shared/ui/header";
import { HeaderWash } from "@/shared/ui/header-wash";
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
import { useHomeSummary } from "@/features/analytics/home/hooks/use-home-summary";
import { HomeSummaryCards } from "@/features/analytics/home/ui/home-summary-cards";
import { HomeQuickLinks } from "@/features/analytics/home/ui/home-quick-links";
import { PlanStatusBanner } from "@/features/subscriptions/ui/plan-status-banner";
import { OnboardingChecklist } from "@/features/onboarding/ui/onboarding-checklist";
import { TipsCarousel } from "@/features/content/ui/tips-carousel";
import { UpcomingBookingsCard } from "@/features/booking/appointments/ui/upcoming-bookings-card";
import {
  usePlanFeature,
  useBookingsEnabled,
} from "@/features/subscriptions/hooks/use-plan-feature";

// Mirrors admin web's overview-dashboard greeting (website-overview-client.tsx)
// — same time-of-day copy, no name interpolation there either.
function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning!";
  if (hour < 18) return "Good afternoon!";
  return "Good evening!";
}

// Home tab — everyone lands here regardless of role, so it can't be
// blocked outright. The merged Overview summary row + quick-action pills
// are ungated (matching /api/dashboard/home-summary, which is
// deliberately auth-only, no permission check) — every role sees them,
// backed by the same endpoint admin web's redesigned Overview page uses.
// A soft brand-color wash sits behind the header down through the stat
// cards — the header renders transparent over it. Deeper reporting
// (channel breakdown, payments, orders, top products, product/customer/
// fulfillment analytics) lives on the separate Analytics screen.
export default function HomeScreen() {
  const tabBarHeight = useTabBarHeight();
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const [refreshing, setRefreshing] = useState(false);

  // Quick actions are commerce-shaped — orders, dispatch, quotes — so a
  // booking merchant is offered four pills that don't describe their day.
  // Same condition the Calendar tab uses (see (tabs)/_layout.tsx), so the
  // two stay in agreement about what kind of business this is.
  const { hasAccess: hasBookings } = usePlanFeature("bookings");
  const { bookingsEnabled } = useBookingsEnabled();
  const showQuickLinks = !(hasBookings && bookingsEnabled);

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

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetchSummary();
    setRefreshing(false);
  }, [refetchSummary]);

  return (
    <View style={styles.container}>
      <HeaderWash />

      <Header transparent />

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
        <View style={styles.headerBlock}>
          <View style={styles.greeting}>
            <Text style={styles.greetingTitle}>{greeting()}</Text>
            <Text style={styles.greetingSubtitle}>
              Here&apos;s what&apos;s happening in your store.
            </Text>
          </View>

          <View style={styles.topBanners}>
            <PlanStatusBanner />
            <OnboardingChecklist />
          </View>
        </View>

        <View style={styles.tabContent}>
          {/* Merged stat grid (gross sales, page views, visits, orders
              fulfilled), backed by /api/dashboard/home-summary — same
              endpoint admin web's redesigned Overview homepage uses. AOV
              is in the response but deliberately not shown here, to keep
              a clean 2x2 grid on mobile instead of admin's 5-tile row. */}
          <View>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionLabel}>Overview</Text>
              <DateRangeSelector
                preset={datePreset}
                onPresetChange={setDatePreset}
                hideCompareMode
              />
            </View>
            <HomeSummaryCards
              data={summary}
              isLoading={summaryLoading}
              forBookings={!showQuickLinks}
            />
          </View>

          {showQuickLinks && (
            <HomeQuickLinks
              recentOrdersCount={summary?.recentOrdersCount ?? 0}
              ordersOnHoldCount={summary?.ordersOnHoldCount ?? 0}
              dispatchRequestsCount={summary?.dispatchRequestsCount ?? 0}
              newQuotesCount={summary?.newQuotesCount ?? 0}
            />
          )}

          {/* Bookings merchants get what is actually coming up in place
              of the commerce quick actions hidden above. */}
          {!showQuickLinks && <UpcomingBookingsCard />}

          <TipsCarousel />
        </View>

        <View style={styles.bottomPad} />
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { paddingTop: 3, gap: 16 },
  headerBlock: { gap: 12 },
  topBanners: { gap: 12 },
  greeting: { paddingHorizontal: 16, gap: 4 },
  greetingTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: Colors.foreground,
  },
  greetingSubtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: Colors.foregroundMuted,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  // Uppercase + tracking so these read as group headers rather than
  // competing with the card titles underneath them.
  sectionLabel: {
    fontSize: 11,
    fontWeight: "500",
    color: Colors.foregroundMuted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  tabContent: { gap: 30 },
  bottomPad: { height: 20 },
});
