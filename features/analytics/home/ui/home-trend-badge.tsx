import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

function fmtPctSigned(p: number | null) {
  if (p === null) return "—";
  const pct = p * 100;
  if (Math.abs(pct) >= 100) return `${pct > 0 ? "+" : ""}99%+`;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}

// Mirrors admin's TrendBadge: negative changes render neutral gray, not
// red — a dip in orders/revenue is normal fluctuation, not an alarm.
export function HomeTrendBadge({
  pct,
  invertGood,
}: {
  pct: number | null;
  invertGood?: boolean;
}) {
  if (pct === null) return null;

  const good = invertGood ? pct < 0 : pct > 0;
  const isZero = pct === 0;
  const color = isZero || !good ? Colors.placeholder : Colors.success;

  return (
    <View style={styles.row}>
      {!isZero && (
        <Feather
          name={good ? "arrow-up-right" : "arrow-down-right"}
          size={10}
          color={color}
        />
      )}
      <Text style={[styles.text, { color }]}>{fmtPctSigned(pct)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 2 },
  text: { fontSize: 11, fontWeight: "600" },
});
