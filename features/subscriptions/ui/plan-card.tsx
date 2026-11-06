import { View, Text, Pressable, StyleSheet, Platform } from "react-native";
import { useState } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { differenceInDays } from "date-fns";
import type { CompanySubscription } from "../types/subscriptions.types";
import { isEnterprisePlan } from "../config/plan-features.map";
import { EnterpriseBankDetailsSheet } from "./enterprise-bank-details-sheet";
import {
  priceForCycle,
  appleProductIdForCycle,
  googleBasePlanIdForCycle,
} from "../config/billing-cycle";
import { useAppleDisplayPrices } from "../hooks/use-apple-display-prices";
import {
  useGoogleDisplayPrices,
  googleDisplayPriceKey,
} from "../hooks/use-google-display-prices";

function getStatusColor(status: string) {
  switch (status) {
    case "active":
      return Colors.success;
    case "trialing":
      return Colors.primary;
    case "past_due":
      return Colors.error;
    default:
      return Colors.placeholder;
  }
}

function getStatusLabel(status: string) {
  return status === "past_due"
    ? "Past due"
    : status.charAt(0).toUpperCase() + status.slice(1);
}

type Props = {
  subscription: CompanySubscription;
  onUpgrade: (planId: string) => void;
  companyName?: string;
};

export function PlanCard({ subscription, onUpgrade, companyName }: Props) {
  const { plan, status, currentPeriodEnd, trialEndsAt, billingCycle } =
    subscription;

  const [bankDetailsOpen, setBankDetailsOpen] = useState(false);

  const endDate = trialEndsAt ?? currentPeriodEnd;
  const daysLeft = endDate
    ? differenceInDays(new Date(endDate), new Date())
    : null;

  const isTrialing = status === "trialing";
  const isExpired = ["expired", "cancelled"].includes(status);
  const isPastDue = status === "past_due";
  const isCustom = isEnterprisePlan(plan.name);
  const statusColor = getStatusColor(status);

  // Same fix as plans-screen.tsx: the actual charge on iOS always goes
  // through Apple's own localized StoreKit price, not the backend's NGN
  // number, and it also wasn't respecting billingCycle at all before
  // (always showed monthlyPriceNGN even when annual). priceForCycle()
  // gives the correct NGN total for whatever cycle this subscription is
  // actually on; Apple's displayPrice (when resolvable) takes priority
  // over that on iOS.
  const totalForCycle = priceForCycle(plan, billingCycle);
  const applePriceId =
    Platform.OS === "ios" ? appleProductIdForCycle(plan, billingCycle) : null;
  const appleDisplayPrices = useAppleDisplayPrices(applePriceId ? [plan] : []);
  const googleBasePlanId =
    Platform.OS === "android" ? googleBasePlanIdForCycle(plan, billingCycle) : null;
  const googleDisplayPrices = useGoogleDisplayPrices(
    googleBasePlanId ? [plan] : [],
  );
  const storeDisplayPrice = applePriceId
    ? appleDisplayPrices[applePriceId]
    : googleBasePlanId && plan.googleProductId
      ? googleDisplayPrices[
          googleDisplayPriceKey(plan.googleProductId, googleBasePlanId)
        ]
      : undefined;

  return (
    <View style={styles.planCard}>
      <View style={styles.planTop}>
        <View style={styles.planNameCol}>
          <Text style={styles.planName} numberOfLines={1}>
            {plan.name}
          </Text>
          {!!plan.description && (
            <Text style={styles.planDesc} numberOfLines={2}>
              {plan.description}
            </Text>
          )}
        </View>
        <View style={styles.statusBadge}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {getStatusLabel(status)}
          </Text>
        </View>
      </View>

      <View style={styles.planPriceRow}>
        {storeDisplayPrice ? (
          <Text style={styles.planPrice}>{storeDisplayPrice}</Text>
        ) : (
          <Text style={styles.planPrice}>
            ₦{totalForCycle.toLocaleString()}
          </Text>
        )}
        <Text style={styles.planPriceSuffix}>
          /{billingCycle === "annual" ? "year" : "month"}
        </Text>
      </View>

      {daysLeft !== null && daysLeft >= 0 && (
        <View style={styles.planDaysRow}>
          <Feather name="clock" size={13} color={Colors.placeholder} />
          <Text style={styles.planDaysText}>
            {isTrialing
              ? `Trial ends in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`
              : `Renews in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`}
          </Text>
        </View>
      )}

      {isCustom ? (
        isPastDue && (
          <Pressable
            style={({ pressed }) => [
              styles.upgradeBtn,
              { backgroundColor: Colors.error },
              pressed && { opacity: 0.85 },
            ]}
            onPress={() => setBankDetailsOpen(true)}
          >
            <Text style={styles.upgradeBtnText}>View bank details</Text>
            <Feather name="arrow-right" size={16} color="#fff" />
          </Pressable>
        )
      ) : (
        (!isTrialing || !isExpired || !isPastDue) && (
          <Pressable
            style={({ pressed }) => [
              styles.upgradeBtn,
              isPastDue && { backgroundColor: Colors.error },
              pressed && { opacity: 0.85 },
            ]}
            onPress={() =>
              isPastDue || isExpired
                ? onUpgrade(plan.id)
                : router.push("/(screens)/billing/plans" as any)
            }
          >
            <Text style={styles.upgradeBtnText}>
              {isPastDue
                ? "Fix payment"
                : isExpired
                  ? "Resubscribe"
                  : "Upgrade now"}
            </Text>
            <Feather name="arrow-right" size={16} color="#fff" />
          </Pressable>
        )
      )}

      {isCustom && !isPastDue && (
        <Text style={styles.customNote}>
          You are on a custom enterprise plan. Contact us to make changes.
        </Text>
      )}

      <EnterpriseBankDetailsSheet
        open={bankDetailsOpen}
        onClose={() => setBankDetailsOpen(false)}
        companyName={companyName}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  planCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    gap: 10,
  },
  planTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  planNameCol: { flexShrink: 1, flexGrow: 1 },
  planName: { fontSize: 18, fontWeight: "600", color: Colors.foreground },
  planDesc: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    flexShrink: 0,
  },
  statusText: { fontSize: 12, fontWeight: "600" },
  planPriceRow: { flexDirection: "row", alignItems: "flex-end", gap: 4 },
  planPrice: { fontSize: 28, fontWeight: "600", color: Colors.foreground },
  planPriceSuffix: { fontSize: 13, color: Colors.placeholder, marginBottom: 4 },
  planDaysRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  planDaysText: { fontSize: 12, color: Colors.placeholder },
  upgradeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 4,
  },
  upgradeBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  customNote: {
    fontSize: 12,
    color: Colors.placeholder,
    textAlign: "center",
  },
});
