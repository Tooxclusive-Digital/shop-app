// features/subscriptions/ui/billing-screen.tsx
import { View, Text, StyleSheet, ScrollView, Alert } from "react-native";
import { useState } from "react";
import { Colors } from "@/shared/constants/colors";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import * as WebBrowser from "expo-web-browser";
import { useBillingSummary } from "../hooks/use-billing-summary";
import { useCreditBundles } from "../hooks/use-credit-bundles";
import { useInitiateTopup } from "../hooks/use-initiate-topup";
import { useInitiateSubscriptionMobile } from "../hooks/use-initiate-subscription-mobile";
import { useVerifyTopupMobile } from "../hooks/use-verify-topup-mobile";
import { useVerifySubscriptionMobile } from "../hooks/use-verify-subscription-mobile";
import { PlanCard } from "./plan-card";
import { CreditsSection } from "./credits-section";
import { BillingHistoryMobile } from "./billing-history-mobile";
import { Ionicons } from "@expo/vector-icons";
import { ScreenHeader } from "@/shared/ui/screen-header";

const PAYMENT_CALLBACK = "mycenta://callback/payment";
const SUBSCRIPTION_CALLBACK = "mycenta://callback/subscription";

function extractReference(url: string): string | null {
  try {
    const params = new URL(url).searchParams;
    return params.get("reference") ?? params.get("trxref") ?? null;
  } catch {
    return null;
  }
}

export function BillingScreen() {
  const insets = useSafeAreaInsets();
  const { data, isLoading, refetch } = useBillingSummary();
  const { data: bundles = [] } = useCreditBundles();
  const initiateTopup = useInitiateTopup();
  const initiateSubscription = useInitiateSubscriptionMobile();
  const verifyTopup = useVerifyTopupMobile();
  const verifySubscription = useVerifySubscriptionMobile();
  const [buyingCredits, setBuyingCredits] = useState(false);

  const { subscription, topups = [], invoices = [] } = data ?? {};

  const handleBuyCredits = async (credits: number) => {
    try {
      const { authorizationUrl } = await initiateTopup.mutateAsync(credits);
      await WebBrowser.openBrowserAsync(authorizationUrl);
      setBuyingCredits(false);
      refetch();
    } catch (e: any) {
      Alert.alert("Error", e?.message ?? "Failed to initiate payment");
    }
  };

  const handleUpgrade = async (planId: string) => {
    try {
      const { authorizationUrl } = await initiateSubscription.mutateAsync({
        planId,
        billingCycle: "monthly",
      });
      await WebBrowser.openBrowserAsync(authorizationUrl);
      refetch();
    } catch (e: any) {
      Alert.alert("Error", e?.message ?? "Failed to initiate upgrade");
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScreenHeader title="Billing & Credits" />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading billing...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader title="Billing & Credits" />
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Plan */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Current plan</Text>
          {subscription ? (
            <PlanCard subscription={subscription} onUpgrade={handleUpgrade} />
          ) : (
            <View style={styles.noPlanCard}>
              <Ionicons name="cube-outline" size={32} color={Colors.border} />
              <Text style={styles.noPlanText}>No active subscription</Text>
              <Text style={styles.noPlanSubtext}>
                Choose a plan to unlock all features
              </Text>
            </View>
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
            <Text style={styles.sectionLabel}>Recent billing</Text>
            <BillingHistoryMobile topups={topups} invoices={invoices} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
    fontSize: 11,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  noPlanCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.border,
    alignItems: "center",
    gap: 8,
  },
  noPlanText: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  noPlanSubtext: { fontSize: 13, color: Colors.placeholder },
});
