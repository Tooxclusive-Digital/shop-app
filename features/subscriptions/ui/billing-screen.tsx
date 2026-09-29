// features/subscriptions/ui/billing-screen.tsx
import { View, Text, StyleSheet, Alert, Platform } from "react-native";
import { Colors } from "@/shared/constants/colors";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useAuthStore } from "@/shared/store/auth-store";
import { useBillingSummary } from "../hooks/use-billing-summary";
import { usePurchaseSubscriptionIOS } from "../hooks/use-purchase-subscription-ios";
import { usePurchaseSubscriptionAndroid } from "../hooks/use-purchase-subscription-android";
import { appleProductIdForCycle, googleBasePlanIdForCycle } from "../config/billing-cycle";
import { PlanCard } from "./plan-card";
import { BillingHistoryMobile } from "./billing-history-mobile";
import { HeaderWash } from "@/shared/ui/header-wash";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { EmptyState } from "@/shared/ui/empty-state";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

function BillingScreenInner() {
  const contentWidth = useContentWidth();
  const insets = useSafeAreaInsets();
  const { session } = useAuthStore();
  const { data, isLoading } = useBillingSummary();
  const { purchase: purchaseIOS } = usePurchaseSubscriptionIOS({
    // See plans-screen.tsx — StoreKit already charged the user by the
    // time this fires, so a backend confirm failure here can't be
    // caught at handleUpgrade's call site; without this it surfaces as
    // an uncaught promise rejection instead of a user-visible message.
    onConfirmError: (e: any) => {
      Alert.alert(
        "Payment received, activation pending",
        getApiErrorMessage(e) ??
          "Your payment went through, but we couldn't activate your plan yet. Try Restore Purchases from the Plans screen, or contact support if this persists.",
      );
    },
  });
  const { purchase: purchaseAndroid } = usePurchaseSubscriptionAndroid({
    onConfirmError: (e: any) => {
      Alert.alert(
        "Payment received, activation pending",
        getApiErrorMessage(e) ??
          "Your payment went through, but we couldn't activate your plan yet. Try Restore Purchases from the Plans screen, or contact support if this persists.",
      );
    },
  });

  const { subscription, invoices = [] } = data ?? {};

  const handleUpgrade = async (planId: string) => {
    // This path is only reached for past-due/expired reactivation (see
    // plan-card.tsx) — general plan browsing already routes to
    // plans-screen.tsx, which has the real cycle picker. Reactivation
    // here always re-pays at the plan's current cycle, so "monthly" is
    // the only cycle this path ever needs.
    const plan = subscription?.plan?.id === planId ? subscription.plan : null;

    if (Platform.OS === "ios") {
      const appleProductId = plan ? appleProductIdForCycle(plan, "monthly") : null;
      if (!appleProductId) {
        Alert.alert("Not available", "This plan isn't set up for App Store purchase yet.");
        return;
      }
      try {
        await purchaseIOS(appleProductId);
      } catch (e: any) {
        Alert.alert("Error", e?.message ?? "Could not start purchase — please try again.");
      }
      return;
    }

    const googleProductId = plan?.googleProductId ?? null;
    const googleBasePlanId = plan ? googleBasePlanIdForCycle(plan, "monthly") : null;
    if (!googleProductId || !googleBasePlanId) {
      Alert.alert("Not available", "This plan isn't set up for Play Store purchase yet.");
      return;
    }
    try {
      await purchaseAndroid(googleProductId, googleBasePlanId);
    } catch (e: any) {
      Alert.alert("Error", e?.message ?? "Could not start purchase — please try again.");
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader title="Billing" />

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading billing...</Text>
        </View>
      ) : (
      <KeyboardAwareScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Plan */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Current Plan</Text>
          {subscription ? (
            <PlanCard
              subscription={subscription}
              onUpgrade={handleUpgrade}
              companyName={session?.user?.firstName}
            />
          ) : (
            <EmptyState
              icon="star"
              title="No active subscription"
              description="Choose a plan to unlock all features"
            />
          )}
        </View>

        {/* History */}
        {invoices.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Recent Billing</Text>
            <BillingHistoryMobile invoices={invoices} />
          </View>
        )}
      </KeyboardAwareScrollView>
      )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: { fontSize: 14, color: Colors.placeholder },
  section: { paddingHorizontal: 16, marginTop: 20 },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 10,
  },
});

export function BillingScreen() {
  return (
    <PermissionScreenGate anyOf={["credits.read"]} name="Billing">
      <BillingScreenInner />
    </PermissionScreenGate>
  );
}
