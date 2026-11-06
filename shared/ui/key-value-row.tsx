import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

/**
 * A detail as a row: the label muted on the left, the value on the right.
 * With onPress it's tap-to-edit and gets a chevron (redesign,
 * 2026-11-06), in place of pencil icons and inline edit buttons.
 */
export function KeyValueRow({
  label,
  value,
  onPress,
  last,
  strong,
  accessibilityLabel,
}: {
  label: string;
  value: React.ReactNode;
  onPress?: () => void;
  last?: boolean;
  /** The bottom line of a sum (Total). */
  strong?: boolean;
  accessibilityLabel?: string;
}) {
  const body = (
    <>
      <Text style={[styles.label, strong && styles.labelStrong]}>{label}</Text>
      {typeof value === "string" || typeof value === "number" ? (
        <Text
          style={[styles.value, strong && styles.valueStrong]}
          numberOfLines={1}
        >
          {value}
        </Text>
      ) : (
        <View style={styles.valueNode}>{value}</View>
      )}
      {onPress ? (
        <Feather name="chevron-right" size={18} color={Colors.placeholder} />
      ) : null}
    </>
  );
  const style = [styles.row, !last && styles.divider];
  if (!onPress) return <View style={style}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? `Edit ${label.toLowerCase()}`}
      style={({ pressed }) => [...style, pressed && styles.pressed]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 46,
    paddingVertical: 8,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  pressed: { opacity: 0.6 },
  label: { fontSize: 15, color: Colors.foregroundMuted },
  labelStrong: { fontWeight: "600", color: Colors.foreground },
  value: {
    flex: 1,
    textAlign: "right",
    fontSize: 15,
    fontWeight: "500",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  valueStrong: { fontSize: 17, fontWeight: "600" },
  valueNode: { flex: 1, alignItems: "flex-end" },
});
