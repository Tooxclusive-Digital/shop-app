import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";
import { useMySubscription } from "../hooks/use-my-subscription";

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / 86_400_000);
}

export function PlanStatusBanner() {
  const { data: subscription } = useMySubscription();

  if (!subscription) return null;

  const { status, trialEndsAt, plan } = subscription;

  let message: string | null = null;
  let iconName = "info";
  let tone: "info" | "warning" = "info";

  if (status === "trialing") {
    const days = daysUntil(trialEndsAt);
    if (days === null) return null;
    message =
      days > 0
        ? `${days} day${days === 1 ? "" : "s"} left in your ${plan.name} trial`
        : "Your trial ends today";
    iconName = "clock";
    tone = "info";
  } else if (status === "past_due") {
    message = "Payment issue — update your billing details";
    iconName = "alert-triangle";
    tone = "warning";
  } else if (status === "expired") {
    message = "Your subscription has expired";
    iconName = "alert-triangle";
    tone = "warning";
  }

  if (!message) return null;

  const colors =
    tone === "warning"
      ? { bg: Colors.errorLight, icon: Colors.error }
      : { bg: Colors.primaryMuted, icon: Colors.primary };

  return (
    <Pressable
      style={({ pressed }) => [pressed && styles.pressed]}
      onPress={() => router.push("/(screens)/billing" as any)}
    >
      <Card style={styles.card}>
        <View style={[styles.iconBadge, { backgroundColor: colors.bg }]}>
          <Feather name={iconName as any} size={16} color={colors.icon} />
        </View>
        <Text style={styles.text}>{message}</Text>
        <Feather name="chevron-right" size={16} color={Colors.placeholder} />
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
  },
  pressed: { opacity: 0.7 },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
});
