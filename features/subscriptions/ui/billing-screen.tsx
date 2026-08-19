// features/subscriptions/ui/billing-screen.tsx
import { View, Text, StyleSheet, ScrollView, Alert, Linking, Platform } from "react-native";
import { useState } from "react";
import { Colors } from "@/shared/constants/colors";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useAuthStore } from "@/shared/store/auth-store";
import { useBillingSummary } from "../hooks/use-billing-summary";
import { useCreditBundles } from "../hooks/use-credit-bundles";
import { useInitiateTopup } from "../hooks/use-initiate-topup";
import { useInitiateSubscriptionMobile } from "../hooks/use-initiate-subscription-mobile";
import { useVerifyTopupMobile } from "../hooks/use-verify-topup-mobile";
import { useVerifySubscriptionMobile } from "../hooks/use-verify-subscription-mobile";
import { openPaystackCheckout } from "../hooks/use-paystack-checkout";
import { PlanCard } from "./plan-card";
import { CreditsSection } from "./credits-section";
import { BillingHistoryMobile } from "./billing-history-mobile";
import { HeaderWash } from "@/shared/ui/header-wash";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { EmptyState } from "@/shared/ui/empty-state";
import FloatIllustration from "@/assets/illustrations/float.svg";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type CheckoutKind = "topup" | "subscription";

function BillingScreenInner() {
  const contentWidth = useContentWidth();
  const insets = useSafeAreaInsets();
  const { session } = useAuthStore();
  const { data, isLoading } = useBillingSummary();
  const { data: bundles = [] } = useCreditBundles();
  const initiateTopup = useInitiateTopup();
  const initiateSubscription = useInitiateSubscriptionMobile();
  const verifyTopup = useVerifyTopupMobile();
  const verifySubscription = useVerifySubscriptionMobile();
  const [buyingCredits, setBuyingCredits] = useState(false);

  const { subscription, topups = [], invoices = [] } = data ?? {};

  const runCheckout = async (
    kind: CheckoutKind,
    reference: string,
    authorizationUrl: string,
  ) => {
    // Polls verify in the background and closes the sheet itself once
    // confirmed, since Paystack's callback_url redirect isn't reliable —
    // on a real device, it showed its own "Payment successful" screen and
    // never auto-redirected. The verify hooks already invalidate the
    // billing summary — no extra refetch needed here.
    const outcome = await openPaystackCheckout(
      authorizationUrl,
      reference,
      async (ref) => {
        try {
          if (kind === "topup") {
            await verifyTopup.mutateAsync(ref);
          } else {
            await verifySubscription.mutateAsync(ref);
          }
          return true;
        } catch {
          return false;
        }
      },
    );

    if (outcome.type !== "success") return;
  };

  // Apple requires digital subscription/credit purchases to go through
  // In-App Purchase rather than an external processor like Paystack (App
  // Review, Guideline 3.1.1) — iOS routes to the web dashboard instead of
  // starting an in-app checkout. Android is unaffected.
  const openWebBilling = () => {
    const adminUrl = process.env.EXPO_PUBLIC_ADMIN_URL;
    Linking.openURL(
      adminUrl ? `${adminUrl}/billing` : "https://app.salescenta.com/billing",
    );
  };

  const handleBuyCredits = async (credits: number) => {
    if (Platform.OS === "ios") {
      openWebBilling();
      return;
    }
    try {
      const { reference, authorizationUrl } =
        await initiateTopup.mutateAsync(credits);
      await runCheckout("topup", reference, authorizationUrl);
      setBuyingCredits(false);
    } catch (e: any) {
      Alert.alert("Error", getApiErrorMessage(e) ?? "Could not initiate payment — please try again.");
    }
  };

  const handleUpgrade = async (planId: string) => {
    if (Platform.OS === "ios") {
      openWebBilling();
      return;
    }
    try {
      const { reference, authorizationUrl } =
        await initiateSubscription.mutateAsync({
          planId,
          billingCycle: "monthly",
        });
      await runCheckout("subscription", reference, authorizationUrl);
    } catch (e: any) {
      Alert.alert("Error", getApiErrorMessage(e) ?? "Could not initiate upgrade — please try again.");
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader title="Billing & Credits" />

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading billing...</Text>
        </View>
      ) : (
      <ScrollView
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
              illustration={FloatIllustration}
              title="No active subscription"
              description="Choose a plan to unlock all features"
            />
          )}
        </View>

        {/* Credits */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Credits</Text>
          <CreditsSection
            subscription={subscription}
            bundles={bundles}
            buying={buyingCredits}
            onToggleBuy={() => setBuyingCredits((v) => !v)}
            onBuy={handleBuyCredits}
            isPending={initiateTopup.isPending || verifyTopup.isPending}
          />
        </View>

        {/* History */}
        {(topups.length > 0 || invoices.length > 0) && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Recent Billing</Text>
            <BillingHistoryMobile topups={topups} invoices={invoices} />
          </View>
        )}
      </ScrollView>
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
