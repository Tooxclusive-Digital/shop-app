import { View, Text, Pressable, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import {
  DIMENSION_UNITS,
  type DimensionUnit,
} from "../config/dimension-units";

/** Which unit the sizes are in: cm, m, in or ft (admin #222). */
export function DimensionUnitChips({
  value,
  onChange,
}: {
  value: DimensionUnit;
  onChange: (unit: DimensionUnit) => void;
}) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Size unit</Text>
      <View style={styles.row}>
        {DIMENSION_UNITS.map((u) => {
          const selected = u.value === value;
          return (
            <Pressable
              key={u.value}
              onPress={() => onChange(u.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.chip, selected && styles.chipOn]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextOn]}>
                {u.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  row: { flexDirection: "row", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipOn: { borderColor: Colors.primary },
  chipText: { fontSize: 14, color: Colors.foreground },
  chipTextOn: { color: Colors.primary, fontWeight: "600" },
});
