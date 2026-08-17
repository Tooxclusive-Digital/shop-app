import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";
import { useMySubscription } from "../hooks/use-my-subscription";
import { isEnterprisePlan } from "../config/plan-features.map";

export function UnlockInsightsBanner() {
  const { data, isLoading } = useMySubscription();
  const planName = data?.plan?.name;

  // Always something more to unlock below the top tier — this is a
  // generic upsell, not gated to one specific feature.
  if (isLoading || isEnterprisePlan(planName)) return null;

  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.iconBadge}>
          <Feather name="zap" size={16} color={Colors.primary} />
        </View>

        <View style={styles.textCol}>
          <Text style={styles.title}>Unlock Smart Sales Insights</Text>
          <Text style={styles.subtitle}>
            Advanced reports, forecasting tools, and team performance
            tracking in one place.
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [
            styles.upgradeBtn,
            pressed && styles.pressed,
          ]}
          onPress={() => router.push("/(screens)/billing" as any)}
        >
          <Text style={styles.upgradeText}>Upgrade Plan</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.learnBtn, pressed && styles.pressed]}
          onPress={() => router.push("/(screens)/billing" as any)}
        >
          <Text style={styles.learnText}>Learn more</Text>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    gap: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  textCol: { flex: 1, gap: 3 },
  title: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.foregroundMuted,
    lineHeight: 17,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  upgradeBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  upgradeText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#fff",
  },
  learnBtn: {
    flex: 1,
    backgroundColor: Colors.muted,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  learnText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  pressed: { opacity: 0.7 },
});
