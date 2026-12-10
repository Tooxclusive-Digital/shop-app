import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Colors } from "@/shared/constants/colors";
import { AssistantMark } from "@/shared/ui/assistant-mark";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useNudges } from "@/features/nudges/hooks/use-nudges";

function FabBadge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{count > 99 ? "99+" : count}</Text>
    </View>
  );
}

export function ZuriFab({ bottom }: { bottom: number }) {
  const { activeStoreId } = useStoreScope();
  const { data: nudges = [] } = useNudges(activeStoreId);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.fab,
        { bottom },
        pressed && styles.pressed,
      ]}
      onPress={() => router.push("/(screens)/zuri" as any)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="AI Assistant"
    >
      {/* The AI Assistant's mark, on white so its blues read. */}
      <AssistantMark size={30} />
      <FabBadge count={nudges.length} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  pressed: { opacity: 0.85 },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.error,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: "#fff",
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#fff",
  },
});
