import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { differenceInDays } from "date-fns";
import type { CompanySubscription } from "../types/subscriptions.types";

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
};

export function PlanCard({ subscription, onUpgrade }: Props) {
  const { plan, status, currentPeriodEnd, trialEndsAt, billingCycle } =
    subscription;

  const endDate = trialEndsAt ?? currentPeriodEnd;
  const daysLeft = endDate
    ? differenceInDays(new Date(endDate), new Date())
    : null;

  const isTrialing = status === "trialing";
  const isExpired = ["expired", "cancelled"].includes(status);
  const isPastDue = status === "past_due";
  const statusColor = getStatusColor(status);

  return (
    <View style={styles.planCard}>
      <View style={styles.planTop}>
        <View>
          <Text style={styles.planName}>{plan.name}</Text>
          {plan.description && (
            <Text style={styles.planDesc}>{plan.description}</Text>
          )}
        </View>
        <View
          style={[styles.statusBadge, { backgroundColor: statusColor + "20" }]}
        >
          <Text style={[styles.statusText, { color: statusColor }]}>
            {getStatusLabel(status)}
          </Text>
        </View>
      </View>

      <View style={styles.planPriceRow}>
        <Text style={styles.planPrice}>
          ₦{plan.monthlyPriceNGN.toLocaleString()}
        </Text>
        <Text style={styles.planPriceSuffix}>
          /{billingCycle === "annual" ? "year" : "month"}
        </Text>
      </View>

      {daysLeft !== null && daysLeft >= 0 && (
        <View style={styles.planDaysRow}>
          <Ionicons name="time-outline" size={13} color={Colors.placeholder} />
          <Text style={styles.planDaysText}>
            {isTrialing
              ? `Trial ends in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`
              : `Renews in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`}
          </Text>
        </View>
      )}

      {(!isTrialing || !isExpired || !isPastDue) && (
        <Pressable
          style={({ pressed }) => [
            styles.upgradeBtn,
            isPastDue && { backgroundColor: Colors.error },
            pressed && { opacity: 0.85 },
          ]}
          onPress={() => onUpgrade(plan.id)}
        >
          <Text style={styles.upgradeBtnText}>
            {isPastDue
              ? "Fix payment"
              : isExpired
                ? "Resubscribe"
                : "Upgrade now"}
          </Text>
          <Ionicons name="arrow-forward" size={16} color="#fff" />
        </Pressable>
      )}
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
  },
  planName: { fontSize: 18, fontWeight: "700", color: Colors.foreground },
  planDesc: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontSize: 12, fontWeight: "600" },
  planPriceRow: { flexDirection: "row", alignItems: "flex-end", gap: 4 },
  planPrice: { fontSize: 28, fontWeight: "700", color: Colors.foreground },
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
  upgradeBtnText: { fontSize: 14, fontWeight: "700", color: "#fff" },
});
