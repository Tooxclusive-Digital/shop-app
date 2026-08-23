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
import { Toggle } from "@/shared/ui/toggle";
import { useEffect, useMemo, useState } from "react";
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
import { useBillingSummary } from "../hooks/use-billing-summary";
import { usePlans } from "../hooks/use-plans";
import { useInitiateSubscriptionMobile } from "../hooks/use-initiate-subscription-mobile";
import { useVerifySubscriptionMobile } from "../hooks/use-verify-subscription-mobile";
import { openPaystackCheckout } from "../hooks/use-paystack-checkout";
import { isEnterprisePlan } from "../config/plan-features.map";
import { PLAN_COMPARISON, type PlanName } from "../config/plan-comparison";
import type { SubscriptionPlan } from "../types/subscriptions.types";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

const POPULAR_PLAN = "Growth";

// Hand-written, not sourced from PLAN_COMPARISON — the shared config
// barely differentiates Enterprise from Pro (mostly the same booleans),
// so the diff-based highlight logic alone undersells it. These are
// deliberately punchy, white-glove selling points.
const ENTERPRISE_PERKS = [
  "Dedicated account manager",
  "Priority onboarding & migration support",
  "Custom integrations built for your workflow",
  "SLA-backed priority support",
  "Custom credit allowance, scaled to you",
];

function isIncludedValue(val: unknown) {
  return val !== false && val !== "—" && val !== "0" && val !== undefined;
}

// Only what's new/upgraded vs. the tier directly below it, so Pro doesn't
// re-list everything Growth already showed — paired with an "Everything
// in [previous]" line in the UI instead. With no previous tier (the
// first visible plan), this returns the full included list instead.
function getNewFeatures(
  planName: PlanName,
  previousPlanName?: PlanName,
): string[] {
  const highlights: string[] = [];

  for (const category of PLAN_COMPARISON.categories) {
    for (const feature of category.features) {
      const val = feature[planName as keyof typeof feature];
      if (!isIncludedValue(val)) continue;

      if (!previousPlanName) {
        highlights.push(
          typeof val === "string" ? `${feature.label} (${val})` : feature.label,
        );
        continue;
      }

      const prevVal = feature[previousPlanName as keyof typeof feature];
      const isNew = !isIncludedValue(prevVal);
      const isUpgradedNumber =
        typeof val === "string" &&
        typeof prevVal === "string" &&
        val !== prevVal;

      if (!isNew && !isUpgradedNumber) continue;

      highlights.push(
        typeof val === "string" ? `${feature.label} (${val})` : feature.label,
      );
    }
  }

  return highlights;
}

function getPrice(plan: SubscriptionPlan, billingCycle: "monthly" | "annual") {
  if (isEnterprisePlan(plan.name)) {
    return { amount: plan.monthlyPriceNGN, suffix: "/month", saving: 0 };
  }

  if (billingCycle === "annual" && plan.annualPriceNGN > 0) {
    return {
      amount: Math.round(plan.annualPriceNGN / 12),
      suffix: "/mo, billed annually",
      saving: Math.round(
        ((plan.monthlyPriceNGN * 12 - plan.annualPriceNGN) /
          (plan.monthlyPriceNGN * 12)) *
          100,
      ),
    };
  }

  return { amount: plan.monthlyPriceNGN, suffix: "/month", saving: 0 };
}

export function PlansScreenInner({ embedded = false }: { embedded?: boolean } = {}) {
  const contentWidth = useContentWidth();
  const insets = useSafeAreaInsets();
  const { data: billing } = useBillingSummary();
  const { data: plans = [], isLoading } = usePlans();
  const initiateSubscription = useInitiateSubscriptionMobile();
  const verifySubscription = useVerifySubscriptionMobile();
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">(
    "monthly",
  );
  const [upgrading, setUpgrading] = useState(false);

  const subscription = billing?.subscription;
  const currentPlanName = subscription?.plan?.name;
  const isEnterpriseUser = isEnterprisePlan(currentPlanName);

  const visiblePlans = useMemo(
    () =>
      plans.filter((plan) => {
        if (plan.name === "Free") return false;
        if (isEnterpriseUser) return plan.name !== "Starter";
        return true;
      }),
    [plans, isEnterpriseUser],
  );

  useEffect(() => {
    if (!selectedPlanId && visiblePlans.length > 0) {
      // Default to the tier above the merchant's current plan, since
      // arriving here is almost always "I want to upgrade" — not "show
      // me my own plan back to myself". Falls back to the current plan
      // (or the first plan) only if there's nothing higher to offer.
      const currentIndex = visiblePlans.findIndex(
        (p) => p.name === currentPlanName,
      );
      const next =
        currentIndex >= 0 ? visiblePlans[currentIndex + 1] : undefined;
      const current = visiblePlans.find((p) => p.name === currentPlanName);
      setSelectedPlanId((next ?? current ?? visiblePlans[0]).id);
    }
  }, [visiblePlans, currentPlanName, selectedPlanId]);

  const selectedPlan = visiblePlans.find((p) => p.id === selectedPlanId);
  const selectedIndex = visiblePlans.findIndex((p) => p.id === selectedPlanId);
  const nextPlan = visiblePlans[selectedIndex + 1];
  const previousPlan = visiblePlans[selectedIndex - 1];

  const handleGetPlan = async (plan: SubscriptionPlan) => {
    if (isEnterprisePlan(plan.name)) {
      Linking.openURL("https://www.salescenta.com/contact-one");
      return;
    }

    if (isEnterpriseUser) {
      Alert.alert(
        "Contact your account manager",
        "Enterprise plans are managed directly — reach out to change your plan.",
      );
      return;
    }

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
          planId: plan.id,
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

      Alert.alert("Success", `You're now on ${plan.name}!`);
    } catch (e: any) {
      const backendMessage: string | undefined = getApiErrorMessage(e);
      Alert.alert(
        "Error",
        backendMessage ?? `Failed to start checkout for ${plan.name}`,
      );
    } finally {
      setUpgrading(false);
    }
  };

  // Embedded mode (e.g. TrialEndedScreen) renders inside the caller's own
  // ScrollView — nesting a scrollable inside a scrollable is fragile on
  // RN, so this becomes a plain View and lets the parent own scrolling.
  const Container = embedded ? View : ScrollView;
  const containerProps = embedded
    ? { style: styles.embeddedContent }
    : {
        style: styles.container,
        contentContainerStyle: [
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ],
        showsVerticalScrollIndicator: false,
      };

  const body = (
    <Container {...(containerProps as any)}>
          {!embedded && (
            <>
              <Text style={styles.heading}>Pricing on your terms</Text>
              <Text style={styles.subheading}>
                Pick the plan that fits your store — upgrade or switch
                anytime.
              </Text>
            </>
          )}

          {isLoading || !selectedPlan ? (
            <Text style={styles.loadingText}>Loading plans…</Text>
          ) : (
            <>
              {/* Monthly / Annual toggle */}
              <View style={styles.cycleToggle}>
                <Text
                  style={[
                    styles.cycleOptionText,
                    billingCycle === "monthly" && styles.cycleOptionTextActive,
                  ]}
                >
                  Monthly
                </Text>
                <Toggle
                  value={billingCycle === "annual"}
                  onValueChange={(v) =>
                    setBillingCycle(v ? "annual" : "monthly")
                  }
                  thumbColor={
                    Platform.OS === "android"
                      ? billingCycle === "annual"
                        ? Colors.primary
                        : "#f4f3f4"
                      : undefined
                  }
                  ios_backgroundColor={Colors.border}
                />
                <Text
                  style={[
                    styles.cycleOptionText,
                    billingCycle === "annual" && styles.cycleOptionTextActive,
                  ]}
                >
                  Annual
                </Text>
                <View style={styles.saveBadge}>
                  <Text style={styles.saveBadgeText}>Save up to 17%</Text>
                </View>
              </View>

              {/* Segmented tabs */}
              <View style={styles.tabs}>
                {visiblePlans.map((plan) => {
                  const active = plan.id === selectedPlanId;
                  return (
                    <Pressable
                      key={plan.id}
                      style={[styles.tab, active && styles.tabActive]}
                      onPress={() => setSelectedPlanId(plan.id)}
                    >
                      <Text
                        style={[styles.tabText, active && styles.tabTextActive]}
                      >
                        {plan.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Next tier teaser */}
              {nextPlan && (
                <Pressable
                  style={styles.teaser}
                  onPress={() => setSelectedPlanId(nextPlan.id)}
                >
                  <View>
                    <Text style={styles.teaserLabel}>
                      Upgrade to {nextPlan.name}
                    </Text>
                    <Text style={styles.teaserValue}>
                      {nextPlan.monthlyCredits.toLocaleString()}{" "}
                      <Text style={styles.teaserValueSuffix}>
                        Credits per month
                      </Text>
                    </Text>
                  </View>
                  <Feather
                    name="chevron-right"
                    size={18}
                    color={Colors.foregroundMuted}
                  />
                </Pressable>
              )}

              {/* Selected plan detail */}
              <View
                style={[
                  styles.planCard,
                  isEnterprisePlan(selectedPlan.name) &&
                    styles.planCardEnterprise,
                ]}
              >
                {currentPlanName === selectedPlan.name ? (
                  <View style={[styles.popularBadge, styles.currentBadge]}>
                    <Text style={styles.popularBadgeText}>Current plan</Text>
                  </View>
                ) : isEnterprisePlan(selectedPlan.name) ? (
                  <View style={[styles.popularBadge, styles.enterpriseBadge]}>
                    <Feather name="award" size={12} color="#1a1a2e" />
                    <Text style={styles.enterpriseBadgeText}>
                      White-glove service
                    </Text>
                  </View>
                ) : (
                  selectedPlan.name === POPULAR_PLAN && (
                    <View style={styles.popularBadge}>
                      <Text style={styles.popularBadgeText}>Most popular</Text>
                    </View>
                  )
                )}

                <View style={styles.priceRow}>
                  <Text style={styles.price}>
                    ₦
                    {getPrice(
                      selectedPlan,
                      billingCycle,
                    ).amount.toLocaleString()}
                  </Text>
                  <Text style={styles.priceSuffix}>
                    {getPrice(selectedPlan, billingCycle).suffix}
                  </Text>
                </View>
                {getPrice(selectedPlan, billingCycle).saving > 0 && (
                  <Text style={styles.savingText}>
                    Save {getPrice(selectedPlan, billingCycle).saving}% vs
                    monthly
                  </Text>
                )}
                {selectedPlan.description && (
                  <Text style={styles.planDesc}>
                    {selectedPlan.description}
                  </Text>
                )}

                {/* CTA sits right after the price, before the feature list —
                  a long feature list would otherwise push it below the fold,
                  forcing a scroll to find the subscribe button. */}
                {currentPlanName === selectedPlan.name ? (
                  <View style={[styles.ctaBtn, styles.ctaBtnDisabled]}>
                    <Text style={styles.ctaBtnText}>Current plan</Text>
                  </View>
                ) : (
                  <Pressable
                    style={({ pressed }) => [
                      styles.ctaBtn,
                      pressed && { opacity: 0.85 },
                    ]}
                    disabled={upgrading}
                    onPress={() => handleGetPlan(selectedPlan)}
                  >
                    <Text style={styles.ctaBtnText}>
                      {upgrading
                        ? "Starting checkout…"
                        : isEnterprisePlan(selectedPlan.name)
                          ? "Contact us"
                          : Platform.OS === "ios"
                            ? "Manage on web"
                            : selectedIndex >
                                visiblePlans.findIndex(
                                  (p) => p.name === currentPlanName,
                                )
                              ? `Upgrade to ${selectedPlan.name}`
                              : `Switch to ${selectedPlan.name}`}
                    </Text>
                  </Pressable>
                )}

                <View style={styles.featureList}>
                  {previousPlan && (
                    <View style={styles.featureRow}>
                      <Feather name="check" size={15} color={Colors.primary} />
                      <Text
                        style={[styles.featureText, styles.featureTextEmphasis]}
                      >
                        Everything in {previousPlan.name}
                      </Text>
                    </View>
                  )}

                  {isEnterprisePlan(selectedPlan.name) &&
                    ENTERPRISE_PERKS.map((f) => (
                      <View key={f} style={styles.featureRow}>
                        <Feather name="award" size={15} color="#b8860b" />
                        <Text
                          style={[styles.featureText, styles.featureTextGold]}
                        >
                          {f}
                        </Text>
                      </View>
                    ))}

                  {getNewFeatures(
                    selectedPlan.name as PlanName,
                    previousPlan?.name as PlanName | undefined,
                  ).map((f) => (
                    <View key={f} style={styles.featureRow}>
                      <Feather name="check" size={15} color={Colors.primary} />
                      <Text style={styles.featureText}>{f}</Text>
                    </View>
                  ))}
                </View>
              </View>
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
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  embeddedContent: { width: "100%", gap: 4 },
  content: { paddingHorizontal: 16, paddingTop: 8, gap: 4 },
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
  cycleToggle: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  cycleOptionText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foregroundMuted,
  },
  cycleOptionTextActive: { color: Colors.primary },
  saveBadge: {
    backgroundColor: Colors.successLight,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  saveBadgeText: { fontSize: 10, fontWeight: "600", color: Colors.success },
  tabs: {
    flexDirection: "row",
    backgroundColor: Colors.muted,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: "center",
  },
  tabActive: { backgroundColor: Colors.primary },
  tabText: { fontSize: 13, fontWeight: "600", color: Colors.foregroundMuted },
  tabTextActive: { color: "#fff" },
  teaser: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    borderRadius: 14,
    padding: 14,
    marginTop: 16,
  },
  teaserLabel: { fontSize: 12, color: Colors.foregroundMuted, marginBottom: 2 },
  teaserValue: { fontSize: 15, fontWeight: "600", color: Colors.primary },
  teaserValueSuffix: {
    fontSize: 13,
    fontWeight: "500",
    color: Colors.foregroundMuted,
  },
  planCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    padding: 18,
    marginTop: 16,
    gap: 4,
  },
  planCardEnterprise: {
    borderColor: "#b8860b",
    borderWidth: 1.5,
    backgroundColor: "#fffdf7",
  },
  popularBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    backgroundColor: Colors.primary,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 8,
  },
  popularBadgeText: { fontSize: 11, fontWeight: "600", color: "#fff" },
  currentBadge: { backgroundColor: Colors.success },
  enterpriseBadge: { backgroundColor: "#f2d98e" },
  enterpriseBadgeText: { fontSize: 11, fontWeight: "600", color: "#1a1a2e" },
  priceRow: { flexDirection: "row", alignItems: "flex-end", gap: 4 },
  price: { fontSize: 30, fontWeight: "600", color: Colors.foreground },
  priceSuffix: { fontSize: 14, color: Colors.placeholder, marginBottom: 4 },
  savingText: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.success,
    marginTop: 2,
  },
  planDesc: { fontSize: 13, color: Colors.foregroundMuted, marginBottom: 8 },
  featureList: { gap: 10, marginTop: 8, marginBottom: 16 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  featureText: { fontSize: 14, color: Colors.foreground, flexShrink: 1 },
  featureTextEmphasis: { fontWeight: "600" },
  featureTextGold: { fontWeight: "600", color: "#8a6d1a" },
  ctaBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  ctaBtnDisabled: { backgroundColor: Colors.border },
  ctaBtnText: { fontSize: 15, fontWeight: "600", color: "#fff" },
});

export function PlansScreen() {
  return (
    <PermissionScreenGate anyOf={["credits.manage"]} name="Plans">
      <PlansScreenInner />
    </PermissionScreenGate>
  );
}
