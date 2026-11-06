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
import { useHomeSummary } from "@/features/analytics/home/hooks/use-home-summary";
import { HomeSummaryCards } from "@/features/analytics/home/ui/home-summary-cards";
import {
  HomeNeedsYou,
  commerceNeedsYou,
} from "@/features/analytics/home/ui/home-needs-you";
import { PlanStatusBanner } from "@/features/subscriptions/ui/plan-status-banner";
import { OnboardingChecklist } from "@/features/onboarding/ui/onboarding-checklist";
import { TipsCarousel } from "@/features/content/ui/tips-carousel";
import { HomeBookings } from "@/features/booking/appointments/ui/home-bookings";
import { SectionHeading } from "@/shared/ui/section-heading";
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
// blocked outright. The summary card is ungated (as
// /api/dashboard/home-summary, deliberately auth-only); the Needs you
// rows link into screens that check their own permissions.
//
// Redesign (2026-11-06): a plain white page. Greeting, the summary card
// (one of two places the blue card stays), what's waiting on the
// merchant as rows, and setup progress as one row. A store that takes
// bookings gets its bookings here instead, and nothing about stock.
export default function HomeScreen() {
  const tabBarHeight = useTabBarHeight();
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const [refreshing, setRefreshing] = useState(false);
  const { data: profile } = useGetProfile();
  const { permissions } = useAuthPermissions();

  // Same condition the tab bar uses (see (tabs)/_layout.tsx), so the two
  // agree about what kind of business this is.
  const { hasAccess: hasBookings } = usePlanFeature("bookings");
  const { bookingsEnabled } = useBookingsEnabled();
  const isBookingsStore = hasBookings && bookingsEnabled;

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

  const counts = useOrderCountsForTabs(
    activeStoreId,
    !isBookingsStore && permissions.includes("orders.read"),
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
          />
        </View>

        {isBookingsStore ? (
          <HomeBookings />
        ) : (
          <HomeNeedsYou items={commerceNeedsYou(counts.onHold, summary)} />
        )}

        <OnboardingChecklist />

        <TipsCarousel />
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
