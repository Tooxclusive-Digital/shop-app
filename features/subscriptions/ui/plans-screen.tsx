import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  StyleSheet,
  Platform,
  Linking,
} from "react-native";
import { useEffect, useState } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { WashHeader } from "@/shared/ui/wash-header";
import { HeaderWash } from "@/shared/ui/header-wash";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { useContentWidth } from "@/shared/ui/content-container";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { useBillingSummary } from "../hooks/use-billing-summary";
import { usePlans } from "../hooks/use-plans";
import { usePurchaseSubscriptionIOS } from "../hooks/use-purchase-subscription-ios";
import { usePurchaseSubscriptionAndroid } from "../hooks/use-purchase-subscription-android";
import { useAppleDisplayPrices } from "../hooks/use-apple-display-prices";
import {
  useGoogleDisplayPrices,
  googleDisplayPriceKey,
} from "../hooks/use-google-display-prices";
import {
  BILLING_CYCLE_ORDER,
  BILLING_CYCLES,
  effectiveMonthlyRate,
  priceForCycle,
  savingsPercent,
  appleProductIdForCycle,
  googleBasePlanIdForCycle,
  type MobileBillingCycle,
} from "../config/billing-cycle";
import type { SubscriptionPlan } from "../types/subscriptions.types";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

const POPULAR_PLAN = "Growth";

// Plain-language deltas vs. the merchant's current plan — quotas are the
// only thing that meaningfully differs between self-serve tiers now, so
// "what changes" is just these numbers going up. Mirrors admin's
// plan-picker.tsx gainsOver() exactly.
function gainsOver(plan: SubscriptionPlan, current: SubscriptionPlan): string[] {
  const gains: string[] = [];

  const teamDelta = plan.features.maxTeamMembers - current.features.maxTeamMembers;
  if (teamDelta > 0) {
    gains.push(`+${teamDelta.toLocaleString()} more team members`);
  }

  const storeDelta = plan.features.maxStores - current.features.maxStores;
  if (storeDelta > 0) {
    gains.push(`+${storeDelta.toLocaleString()} more store${storeDelta === 1 ? "" : "s"}`);
  }

  const creditDelta = plan.monthlyCredits - current.monthlyCredits;
  if (creditDelta > 0) {
    gains.push(`+${creditDelta.toLocaleString()} more credits/month`);
  }

  if (plan.features.prioritySupport && !current.features.prioritySupport) {
    gains.push("Priority support");
  }

  return gains;
}

export function PlansScreenInner({ embedded = false }: { embedded?: boolean } = {}) {
  const contentWidth = useContentWidth();
  const insets = useSafeAreaInsets();
  const { data: billing } = useBillingSummary();
  const { data: plans = [], isLoading } = usePlans();
  const appleDisplayPrices = useAppleDisplayPrices(plans);
  const googleDisplayPrices = useGoogleDisplayPrices(plans);
  const {
    purchase: purchaseIOS,
    restore: restoreIOS,
    isRestoring: restoringIOS,
  } = usePurchaseSubscriptionIOS({
    // Apple already charged the user by the time this fires — a network
    // drop or backend error here can't be caught at the requestPurchase()
    // call site (expo-iap invokes onPurchaseSuccess internally), so this
    // is the only way to tell the user their payment needs following up
    // instead of a silent uncaught-promise-rejection failure.
    onConfirmError: (e: any) => {
      Alert.alert(
        "Payment received, activation pending",
        getApiErrorMessage(e) ??
          "Your payment went through, but we couldn't activate your plan yet. Try Restore Purchases, or contact support if this persists.",
      );
    },
  });
  const {
    purchase: purchaseAndroid,
    restore: restoreAndroid,
    isRestoring: restoringAndroid,
  } = usePurchaseSubscriptionAndroid({
    onConfirmError: (e: any) => {
      Alert.alert(
        "Payment received, activation pending",
        getApiErrorMessage(e) ??
          "Your payment went through, but we couldn't activate your plan yet. Try Restore Purchases, or contact support if this persists.",
      );
    },
  });
  const [billingCycle, setBillingCycle] = useState<MobileBillingCycle>("monthly");
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [upgrading, setUpgrading] = useState(false);

  // Silent reconciliation on mount: if StoreKit already charged the user
  // but the app crashed/lost connectivity before the backend confirm
  // call completed (see use-purchase-subscription-ios.ts), this replays
  // whatever entitlement StoreKit still has queued — without it, that
  // gap would only ever get fixed by the user manually tapping Restore.
  // Deliberately silent (no toast/alert) since most of the time there's
  // nothing to reconcile; a loud UI for the common no-op case would be
  // more surprising than helpful.
  useEffect(() => {
    if (Platform.OS === "ios") {
      restoreIOS().catch(() => {});
    } else if (Platform.OS === "android") {
      restoreAndroid().catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const subscription = billing?.subscription;
  const currentPlanName = subscription?.plan?.name;

  // No Free, no Enterprise — Enterprise is manually billed (see
  // SubscriptionGate/plan-features.map's isEnterprisePlan), never
  // something a self-serve merchant picks from this screen.
  const visiblePlans = plans.filter(
    (plan) => plan.name !== "Free" && plan.name !== "Enterprise",
  );

  if (!selectedPlanId && visiblePlans.length > 0) {
    // Default to the tier above the merchant's current plan — arriving
    // here is almost always "I want to upgrade," not "show me my own
    // plan back to myself". Falls back to the current plan (or the
    // first plan) only if there's nothing higher to offer. Computed
    // directly during render rather than in an effect — this only ever
    // needs to run once, the moment plans finish loading.
    const currentIndex = visiblePlans.findIndex((p) => p.name === currentPlanName);
    const next = currentIndex >= 0 ? visiblePlans[currentIndex + 1] : undefined;
    const current = visiblePlans.find((p) => p.name === currentPlanName);
    setSelectedPlanId((next ?? current ?? visiblePlans[0]).id);
  }

  const selectedPlan = visiblePlans.find((p) => p.id === selectedPlanId);
  const currentPlanIndex = visiblePlans.findIndex((p) => p.name === currentPlanName);

  const currentPlan = visiblePlans.find((p) => p.name === currentPlanName);
  const nextPlan =
    currentPlanIndex >= 0 ? visiblePlans[currentPlanIndex + 1] : undefined;
  const gains = currentPlan && nextPlan ? gainsOver(nextPlan, currentPlan) : [];

  // Runs the actual purchase — pulled out of handleGetPlan so the
  // downgrade confirmation below can gate it without duplicating the
  // StoreKit call itself.
  const purchaseSelectedPlanIOS = async () => {
    if (!selectedPlan) return;

    const appleProductId = appleProductIdForCycle(selectedPlan, billingCycle);
    if (!appleProductId) {
      Alert.alert(
        "Not available",
        `${selectedPlan.name} (${BILLING_CYCLES[billingCycle].label}) isn't set up for App Store purchase yet.`,
      );
      return;
    }

    setUpgrading(true);
    try {
      await purchaseIOS(appleProductId);
      Alert.alert("Success", `You're now on ${selectedPlan.name}!`);
    } catch (e: any) {
      // A cancelled purchase sheet isn't an error worth alerting on —
      // expo-iap surfaces it through onPurchaseError, not this catch,
      // so anything landing here is a genuine failure to start.
      Alert.alert("Error", e?.message ?? "Could not start purchase — please try again.");
    } finally {
      setUpgrading(false);
    }
  };

  // Runs the actual Play Billing purchase — mirrors
  // purchaseSelectedPlanIOS's split from handleGetPlan for the same
  // reason: the downgrade confirmation below needs to gate it without
  // duplicating the requestPurchase() call itself.
  const purchaseSelectedPlanAndroid = async () => {
    if (!selectedPlan) return;

    const googleProductId = selectedPlan.googleProductId;
    const basePlanId = googleBasePlanIdForCycle(selectedPlan, billingCycle);
    if (!googleProductId || !basePlanId) {
      Alert.alert(
        "Not available",
        `${selectedPlan.name} (${BILLING_CYCLES[billingCycle].label}) isn't set up for Play Store purchase yet.`,
      );
      return;
    }

    setUpgrading(true);
    try {
      await purchaseAndroid(googleProductId, basePlanId);
      Alert.alert("Success", `You're now on ${selectedPlan.name}!`);
    } catch (e: any) {
      // Same reasoning as iOS: a cancelled purchase sheet surfaces
      // through onPurchaseError, not this catch — anything landing here
      // is a genuine failure to start.
      Alert.alert("Error", e?.message ?? "Could not start purchase — please try again.");
    } finally {
      setUpgrading(false);
    }
  };

  const handleGetPlan = async () => {
    if (!selectedPlan) return;

    // Both platforms must go through their store's in-app purchase —
    // iOS via Guideline 3.1.1, Android via Play's equivalent policy for
    // digital subscriptions. Tapping a lower tier than the current plan
    // isn't blocked (a merchant may genuinely want to downgrade), but
    // both stores charge immediately on confirm with no in-app "are you
    // sure" step of their own — so this is the only chance to catch an
    // accidental tap before money moves. visiblePlans is already ordered
    // Starter -> Growth -> Pro (see the "tier above" default logic
    // above), so a lower array index than the current plan's is a
    // downgrade.
    const selectedIndex = visiblePlans.findIndex((p) => p.id === selectedPlan.id);
    const isDowngrade =
      currentPlanIndex >= 0 && selectedIndex >= 0 && selectedIndex < currentPlanIndex;

    const runPurchase =
      Platform.OS === "ios" ? purchaseSelectedPlanIOS : purchaseSelectedPlanAndroid;

    if (isDowngrade) {
      Alert.alert(
        "Switch to a lower plan?",
        `You're currently on ${currentPlanName}. Switching to ${selectedPlan.name} may remove features and lower quotas you're using today.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Continue",
            style: "destructive",
            onPress: () => {
              runPurchase();
            },
          },
        ],
      );
      return;
    }

    await runPurchase();
  };
  // Embedded mode (e.g. TrialEndedScreen/SubscriptionLapsedScreen) renders
  // inside the caller's own ScrollView — nesting a scrollable inside a
  // scrollable is fragile on RN, so this becomes a plain View and lets
  // the parent own scrolling. The bottom-pinned CTA only applies to the
  // standalone screen; embedded mode keeps its CTA inline since the
  // caller owns its own bottom of screen.
  const Container = embedded ? View : ScrollView;
  const containerProps = embedded
    ? { style: styles.embeddedContent }
    : {
        style: styles.container,
        contentContainerStyle: styles.content,
        showsVerticalScrollIndicator: false,
      };

  const handleRestore = async () => {
    try {
      const restored =
        Platform.OS === "ios" ? await restoreIOS() : await restoreAndroid();
      Alert.alert(
        restored ? "Restored" : "Nothing to restore",
        restored
          ? "Your purchase has been restored."
          : Platform.OS === "ios"
            ? "No previous purchase was found for this Apple ID."
            : "No previous purchase was found for this Google account.",
      );
    } catch (e: any) {
      Alert.alert("Error", e?.message ?? "Could not restore purchases — please try again.");
    }
  };

  // A plan is only "current" at the cycle it is actually billed on. Name
  // alone said Growth-monthly and Growth-yearly were the same thing, so
  // switching the toggle to yearly still read "Current plan" with the
  // button disabled — a merchant on monthly had no way to move to annual
  // from this screen at all.
  const isCurrentSelected =
    !!selectedPlan &&
    currentPlanName === selectedPlan.name &&
    subscription?.billingCycle === billingCycle;
  const ctaLabel = !selectedPlan
    ? ""
    : isCurrentSelected
      ? "Current plan"
      : upgrading
        ? "Starting checkout…"
        : "Select Plan";

  const body = (
    <Container {...(containerProps as any)}>
      {!embedded && (
        <>
          <Text style={styles.heading}>Pricing on your terms</Text>
          <Text style={styles.subheading}>
            Pick the plan that fits your store — upgrade or switch anytime.
          </Text>
        </>
      )}

      {isLoading || !selectedPlan ? (
        <Text style={styles.loadingText}>Loading plans…</Text>
      ) : (
        <>
          {/* Billing cycle — the app's existing pill-tab switcher
              (originally ported from this same screen), not a
              hand-rolled chip row. */}
          <View style={styles.cycleRow}>
            <SegmentedTabs
              tabs={BILLING_CYCLE_ORDER.map((cycle) => ({
                label: BILLING_CYCLES[cycle].label,
                value: cycle,
              }))}
              value={billingCycle}
              onChange={setBillingCycle}
              scrollable
            />
          </View>

          {/* Plan selector — same pill switcher, one tab per plan. */}
          <View style={styles.cycleRow}>
            <SegmentedTabs
              tabs={visiblePlans.map((plan) => ({
                label: plan.name,
                value: plan.id,
              }))}
              value={selectedPlanId ?? ""}
              onChange={setSelectedPlanId}
            />
          </View>

          <PlanCard
            plan={selectedPlan}
            billingCycle={billingCycle}
            isPopular={selectedPlan.name === POPULAR_PLAN}
            isCurrent={isCurrentSelected}
            appleDisplayPrices={appleDisplayPrices}
            googleDisplayPrices={googleDisplayPrices}
          />

          {gains.length > 0 && nextPlan && selectedPlan.id === nextPlan.id && (
            <View style={styles.gainBox}>
              <View style={styles.gainHeader}>
                <Feather name="trending-up" size={14} color={Colors.primary} />
                <Text style={styles.gainHeaderText}>
                  What you gain moving to {nextPlan.name}
                </Text>
              </View>
              {gains.map((g) => (
                <Text key={g} style={styles.gainItem}>
                  {g}
                </Text>
              ))}
            </View>
          )}

          {embedded && (
            <Pressable
              style={({ pressed }) => [
                styles.ctaBtn,
                styles.ctaBtnInline,
                isCurrentSelected && styles.ctaBtnDisabled,
                pressed && !isCurrentSelected && { opacity: 0.85 },
              ]}
              disabled={upgrading || isCurrentSelected}
              onPress={handleGetPlan}
            >
              <Text style={styles.ctaBtnText}>{ctaLabel}</Text>
            </Pressable>
          )}

          {/* App Review checks for this explicitly on any app selling
              auto-renewable subscriptions via StoreKit — must be visible,
              not buried in Settings. Shown on Android too, both as a
              genuine recovery path and for parity. */}
          <Pressable
            style={styles.restoreLink}
            disabled={restoringIOS || restoringAndroid}
            onPress={handleRestore}
          >
            <Text style={styles.restoreLinkText}>
              {restoringIOS || restoringAndroid ? "Restoring…" : "Restore Purchases"}
            </Text>
          </Pressable>

          {/* Apple requires Privacy Policy + Terms of Use be visible on
              any screen that sells auto-renewable subscriptions — same
              URLs as the signup screen's checkbox links. */}
          <Text style={styles.legalText}>
            By subscribing you agree to our{" "}
            <Text
              style={styles.legalLink}
              onPress={() => Linking.openURL("https://www.salescenta.com/terms")}
            >
              Terms of Use
            </Text>{" "}
            and{" "}
            <Text
              style={styles.legalLink}
              onPress={() => Linking.openURL("https://www.salescenta.com/privacy")}
            >
              Privacy Policy
            </Text>
            .
          </Text>
        </>
      )}
    </Container>
  );

  if (embedded) return body;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="Pricing"
          onBack={() =>
            router.canGoBack()
              ? router.back()
              : router.replace("/(drawer)/(tabs)" as any)
          }
        />
        {body}

        {/* Pinned outside the ScrollView so it stays fixed at the bottom
            of the screen regardless of scroll position, matching the
            reference layout — not part of the scrollable content. */}
        {!isLoading && selectedPlan && (
          <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
            <Pressable
              style={({ pressed }) => [
                styles.ctaBtn,
                isCurrentSelected && styles.ctaBtnDisabled,
                pressed && !isCurrentSelected && { opacity: 0.85 },
              ]}
              disabled={upgrading || isCurrentSelected}
              onPress={handleGetPlan}
            >
              <Text style={styles.ctaBtnText}>{ctaLabel}</Text>
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

// Quota-first: price and the numbers that actually differ between tiers
// (team members, stores, credits, support) are the whole card — mirrors
// admin's plan-picker.tsx PlanCard. There is nothing else to disclose;
// almost every feature ships to every self-serve tier now. The CTA
// itself lives outside this card (pinned to the screen bottom in the
// standalone screen, inline in embedded mode) — see PlansScreenInner.
function PlanCard({
  plan,
  billingCycle,
  isPopular,
  isCurrent,
  appleDisplayPrices,
  googleDisplayPrices,
}: {
  plan: SubscriptionPlan;
  billingCycle: MobileBillingCycle;
  isPopular: boolean;
  isCurrent: boolean;
  appleDisplayPrices?: Record<string, string>;
  googleDisplayPrices?: Record<string, string>;
}) {
  const monthlyRate = effectiveMonthlyRate(plan, billingCycle);
  const totalForCycle = priceForCycle(plan, billingCycle);
  const saving = savingsPercent(plan, billingCycle);
  const isMultiMonth = BILLING_CYCLES[billingCycle].months > 1;

  // On both stores the actual charge goes through their own localized
  // price, not the backend's NGN number — showing NGN there is flatly
  // wrong for any buyer outside Nigeria. Both displayPrice values are
  // pre-formatted total-for-the-cycle strings (e.g. "$9.99"), so unlike
  // the NGN path we can't also derive an effective-monthly-rate or
  // savings % from them — those sub-figures are dropped when a store
  // price is showing, to avoid computing a number that isn't real.
  const applePriceId =
    Platform.OS === "ios" ? appleProductIdForCycle(plan, billingCycle) : null;
  const googleBasePlanId =
    Platform.OS === "android" ? googleBasePlanIdForCycle(plan, billingCycle) : null;
  const storeDisplayPrice = applePriceId
    ? appleDisplayPrices?.[applePriceId]
    : googleBasePlanId && plan.googleProductId
      ? googleDisplayPrices?.[
          googleDisplayPriceKey(plan.googleProductId, googleBasePlanId)
        ]
      : undefined;

  return (
    <View
      style={[
        styles.planCard,
        isPopular && styles.planCardPopular,
        isCurrent && styles.planCardCurrent,
      ]}
    >
      {isPopular && !isCurrent && (
        <View style={[styles.badge, styles.badgePopular]}>
          <Text style={styles.badgeText}>Most popular</Text>
        </View>
      )}
      {isCurrent && (
        <View style={[styles.badge, styles.badgeCurrent]}>
          <Text style={styles.badgeText}>Current plan</Text>
        </View>
      )}

      <Text style={styles.planName}>{plan.name}</Text>
      {!!plan.description && (
        <Text style={styles.planDesc}>{plan.description}</Text>
      )}

      <View style={styles.priceRow}>
        {storeDisplayPrice ? (
          <>
            <Text style={styles.price}>{storeDisplayPrice}</Text>
            <Text style={styles.priceSuffix}>
              /{isMultiMonth ? BILLING_CYCLES[billingCycle].label.toLowerCase() : "month"}
            </Text>
          </>
        ) : isMultiMonth ? (
          <>
            <Text style={styles.price}>₦{totalForCycle.toLocaleString()}</Text>
            <Text style={styles.priceSuffix}>
              /{BILLING_CYCLES[billingCycle].label.toLowerCase()}
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.price}>₦{monthlyRate.toLocaleString()}</Text>
            <Text style={styles.priceSuffix}>/month</Text>
          </>
        )}
      </View>
      {isMultiMonth && !storeDisplayPrice && (
        <Text style={styles.monthlyRateText}>
          ₦{monthlyRate.toLocaleString()}/month
          {saving > 0 && <Text style={styles.savingText}> · Save {saving}%</Text>}
        </Text>
      )}

      <View style={styles.quotaList}>
        <QuotaItem
          icon="users"
          label={`${plan.features.maxTeamMembers.toLocaleString()} team members`}
        />
        <QuotaItem
          icon="shopping-bag"
          label={`${plan.features.maxStores.toLocaleString()} store${plan.features.maxStores === 1 ? "" : "s"}`}
        />
        <QuotaItem
          icon="zap"
          label={`${plan.monthlyCredits.toLocaleString()} credits/month`}
        />
        {plan.features.prioritySupport && (
          <QuotaItem icon="headphones" label="Priority support" />
        )}
      </View>
    </View>
  );
}

function QuotaItem({
  icon,
  label,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
}) {
  return (
    <View style={styles.quotaRow}>
      <Feather name={icon} size={14} color={Colors.primary} />
      <Text style={styles.quotaText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  embeddedContent: { width: "100%", gap: 4 },
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 100, gap: 4 },
  heading: {
    fontSize: 22,
    fontWeight: "600",
    color: Colors.foreground,
    marginTop: 8,
  },
  subheading: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    marginTop: 4,
    marginBottom: 16,
  },
  loadingText: {
    textAlign: "center",
    marginTop: 40,
    color: Colors.placeholder,
    fontSize: 14,
  },
  cycleRow: { marginBottom: 20 },
  planCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    padding: 18,
    gap: 4,
  },
  planCardPopular: { borderColor: Colors.primary, borderWidth: 1.5 },
  planCardCurrent: { borderColor: Colors.primary, borderWidth: 1.5 },
  badge: {
    alignSelf: "flex-start",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 6,
  },
  badgePopular: { backgroundColor: Colors.primary },
  badgeCurrent: { backgroundColor: Colors.success },
  badgeText: { fontSize: 11, fontWeight: "600", color: "#fff" },
  planName: { fontSize: 18, fontWeight: "700", color: Colors.foreground },
  planDesc: { fontSize: 13, color: Colors.foregroundMuted, marginTop: 2 },
  priceRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
    marginTop: 10,
  },
  price: { fontSize: 28, fontWeight: "700", color: Colors.foreground },
  priceSuffix: { fontSize: 13, color: Colors.placeholder, marginBottom: 4 },
  monthlyRateText: { fontSize: 12, color: Colors.foregroundMuted, marginTop: 2 },
  savingText: { fontWeight: "600", color: Colors.success },
  quotaList: { gap: 8, marginTop: 14, marginBottom: 16 },
  quotaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  quotaText: { fontSize: 13, color: Colors.foreground },
  ctaBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  ctaBtnDisabled: { backgroundColor: Colors.border },
  ctaBtnText: { fontSize: 15, fontWeight: "600", color: "#fff" },
  ctaBtnInline: { marginTop: 20 },
  restoreLink: { alignItems: "center", marginTop: 12, paddingVertical: 8 },
  restoreLinkText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  legalText: {
    fontSize: 12,
    color: Colors.foregroundMuted,
    textAlign: "center",
    lineHeight: 18,
    marginTop: 8,
    paddingHorizontal: 16,
  },
  legalLink: { color: Colors.primary, fontWeight: "600" },
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    backgroundColor: Colors.background,
  },
  gainBox: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 16,
    padding: 16,
    marginTop: 20,
    gap: 6,
  },
  gainHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  gainHeaderText: { fontSize: 13, fontWeight: "600", color: Colors.primary },
  gainItem: { fontSize: 13, color: Colors.foregroundMuted },
});

export function PlansScreen() {
  return (
    <PermissionScreenGate anyOf={["credits.manage"]} name="Plans">
      <PlansScreenInner />
    </PermissionScreenGate>
  );
}
