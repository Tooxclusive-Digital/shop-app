import { View, Text, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";

/**
 * A status as a small coloured dot and a muted label, in place of tinted
 * pills (redesign, 2026-11-06): the colour carries the state, the text
 * stays quiet.
 */
export function StatusDot({ label, color }: { label: string; color: string }) {
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { fontSize: 12, color: Colors.foregroundMuted },
});
