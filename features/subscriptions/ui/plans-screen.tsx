import {
  View,
  Text,
  ScrollView,
  Pressable,
  Platform,
  Alert,
  Linking,
  StyleSheet,
} from "react-native";
import { useState } from "react";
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
import { useInitiateSubscriptionMobile } from "../hooks/use-initiate-subscription-mobile";
import { useVerifySubscriptionMobile } from "../hooks/use-verify-subscription-mobile";
import { openPaystackCheckout } from "../hooks/use-paystack-checkout";
import {
  BILLING_CYCLE_ORDER,
  BILLING_CYCLES,
  effectiveMonthlyRate,
  priceForCycle,
  savingsPercent,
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
  const initiateSubscription = useInitiateSubscriptionMobile();
  const verifySubscription = useVerifySubscriptionMobile();
  const [billingCycle, setBillingCycle] = useState<MobileBillingCycle>("monthly");
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [upgrading, setUpgrading] = useState(false);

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

  const handleGetPlan = async () => {
    if (!selectedPlan) return;

    // Apple's guidelines require a digital subscription to be purchased
    // via In-App Purchase, not an external processor like Paystack — see
    // App Review rejection, Guideline 3.1.1. Rather than build/maintain a
    // second StoreKit billing path for a purchase that isn't the app's
    // core product, iOS routes to the web dashboard instead; Android is
    // unaffected and keeps the in-app Paystack flow.
    if (Platform.OS === "ios") {
      const adminUrl = process.env.EXPO_PUBLIC_ADMIN_URL;
      Linking.openURL(
        adminUrl ? `${adminUrl}/billing` : "https://app.salescenta.com/billing",
      );
      return;
    }

    setUpgrading(true);
    try {
      const { reference, authorizationUrl } =
        await initiateSubscription.mutateAsync({
          planId: selectedPlan.id,
          billingCycle,
        });

      // Paystack's own hosted checkout, opened in an in-app browser sheet
      // (not a WebView) — see use-paystack-checkout.ts for why. Polls
      // verify in the background and closes the sheet itself once
      // confirmed, since Paystack's callback_url redirect isn't reliable.
      const outcome = await openPaystackCheckout(
        authorizationUrl,
        reference,
        async (ref) => {
          try {
            await verifySubscription.mutateAsync(ref);
            return true;
          } catch {
            return false;
          }
        },
      );
      if (outcome.type !== "success") return;

      Alert.alert("Success", `You're now on ${selectedPlan.name}!`);
    } catch (e: any) {
      const backendMessage: string | undefined = getApiErrorMessage(e);
      Alert.alert(
        "Error",
        backendMessage ?? `Failed to start checkout for ${selectedPlan.name}`,
      );
    } finally {
      setUpgrading(false);
    }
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

  const isCurrentSelected = !!selectedPlan && currentPlanName === selectedPlan.name;
  const ctaLabel = !selectedPlan
    ? ""
    : isCurrentSelected
      ? "Current plan"
      : upgrading
        ? "Starting checkout…"
        : Platform.OS === "ios"
          ? "Manage on web"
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
}: {
  plan: SubscriptionPlan;
  billingCycle: MobileBillingCycle;
  isPopular: boolean;
  isCurrent: boolean;
}) {
  const monthlyRate = effectiveMonthlyRate(plan, billingCycle);
  const totalForCycle = priceForCycle(plan, billingCycle);
  const saving = savingsPercent(plan, billingCycle);
  const isMultiMonth = BILLING_CYCLES[billingCycle].months > 1;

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
      {plan.description && (
        <Text style={styles.planDesc}>{plan.description}</Text>
      )}

      <View style={styles.priceRow}>
        {isMultiMonth ? (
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
      {isMultiMonth && (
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
