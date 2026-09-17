// features/subscriptions/ui/billing-screen.tsx
import { View, Text, StyleSheet, Alert, Platform } from "react-native";
import { Colors } from "@/shared/constants/colors";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useAuthStore } from "@/shared/store/auth-store";
import { useBillingSummary } from "../hooks/use-billing-summary";
import { useInitiateSubscriptionMobile } from "../hooks/use-initiate-subscription-mobile";
import { useVerifySubscriptionMobile } from "../hooks/use-verify-subscription-mobile";
import { openPaystackCheckout } from "../hooks/use-paystack-checkout";
import { usePurchaseSubscriptionIOS } from "../hooks/use-purchase-subscription-ios";
import { appleProductIdForCycle } from "../config/billing-cycle";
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
  const initiateSubscription = useInitiateSubscriptionMobile();
  const verifySubscription = useVerifySubscriptionMobile();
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

  const { subscription, invoices = [] } = data ?? {};

  const handleUpgrade = async (planId: string) => {
    // This path is only reached for past-due/expired reactivation (see
    // plan-card.tsx) — general plan browsing already routes to
    // plans-screen.tsx, which has the real cycle picker. Reactivation
    // here always re-pays at the plan's current cycle, so "monthly" is
    // the same default already used below for the Paystack path.
    if (Platform.OS === "ios") {
      const plan = subscription?.plan?.id === planId ? subscription.plan : null;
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

    try {
      const { reference, authorizationUrl } =
        await initiateSubscription.mutateAsync({
          planId,
          billingCycle: "monthly",
        });

      // Paystack's own hosted checkout, opened in an in-app browser sheet
      // (not a WebView) — see use-paystack-checkout.ts for why. Polls
      // verify in the background and closes the sheet itself once
      // confirmed, since Paystack's callback_url redirect isn't reliable —
      // on a real device, it showed its own "Payment successful" screen
      // and never auto-redirected. verifySubscription already invalidates
      // the billing summary — no extra refetch needed here.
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
      if (outcome.type !== "success") {
        // See plans-screen.tsx: an unconfirmed outcome isn't proof the
        // merchant didn't pay, so tell them where to look instead of
        // returning silently.
        Alert.alert(
          "Payment not confirmed",
          "If you completed the payment, it can take a moment to arrive. Pull to refresh to check again.",
        );
        return;
      }

      Alert.alert("Success", "Your subscription is now active.");
    } catch (e: any) {
      Alert.alert("Error", getApiErrorMessage(e) ?? "Could not initiate upgrade — please try again.");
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
