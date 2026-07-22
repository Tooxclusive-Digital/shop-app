import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";
import { useListDispatches } from "../hooks/use-dispatches";
import { usePlanFeature } from "@/features/subscriptions/hooks/use-plan-feature";

export function PendingDispatchesBanner() {
  const { hasAccess } = usePlanFeature("dispatch");
  const { data: dispatches = [] } = useListDispatches("pending");
  const count = dispatches.length;

  if (!hasAccess || !count) return null;

  return (
    <Pressable
      style={({ pressed }) => [pressed && styles.pressed]}
      onPress={() => router.push("/(screens)/inventory/dispatches" as any)}
    >
      <Card style={styles.card}>
        <View style={styles.iconBadge}>
          <Feather name="truck" size={16} color={Colors.warning} />
        </View>
        <Text style={styles.text}>
          {count} order{count === 1 ? "" : "s"} awaiting dispatch
        </Text>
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
    backgroundColor: Colors.warningLight,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
  },
});
