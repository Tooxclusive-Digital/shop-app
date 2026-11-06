import { Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

/**
 * A screen's "+ New" in its header (redesign, 2026-11-06): one blue pill
 * that says what it does, in place of the round "+" icons.
 */
export function NewButton({
  onPress,
  label = "New",
  accessibilityLabel,
}: {
  onPress: () => void;
  label?: string;
  /** What it makes, for screen readers ("New discount"). */
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
    >
      <Feather name="plus" size={16} color="#fff" />
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    marginRight: 8,
    borderRadius: 18,
    backgroundColor: Colors.primary,
  },
  text: { fontSize: 14, fontWeight: "600", color: "#fff" },
  pressed: { opacity: 0.8 },
});
