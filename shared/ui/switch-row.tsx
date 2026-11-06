import { View, Text, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import { Toggle } from "@/shared/ui/toggle";

/**
 * Something on or off, as a row: the label, a line saying what it does,
 * and the switch (redesign, 2026-11-06). `children` goes under the hint
 * (a "Why can't I?" link, say).
 */
export function SwitchRow({
  label,
  hint,
  value,
  onValueChange,
  disabled,
  last,
  children,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  last?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <View style={[styles.row, !last && styles.divider]}>
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        {children}
      </View>
      <Toggle
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 58,
    paddingVertical: 10,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  text: { flex: 1, minWidth: 0, gap: 2 },
  label: { fontSize: 15, fontWeight: "500", color: Colors.foreground },
  hint: { fontSize: 13, lineHeight: 18, color: Colors.foregroundMuted },
});
