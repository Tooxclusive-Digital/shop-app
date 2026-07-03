import { View, Text, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fmtCompactMajor } from "@/shared/utils/format-naira";
import { CommerceGrossSalesCards } from "../types/commerce-analytics.type";

type Delta = {
  current: number;
  previous: number;
  change: number;
  changePct: number | null;
};

function DeltaBadge({
  delta,
  invertGood,
}: {
  delta: Delta;
  invertGood?: boolean;
}) {
  const pct = delta.changePct;
  if (pct === null) return <Text style={styles.neutral}>—</Text>;
  const good = invertGood ? pct < 0 : pct > 0;
  const isZero = pct === 0;
  const color = isZero ? "#8888a0" : good ? "#16a34a" : "#dc2626";
  const sign = pct > 0 ? "+" : "";
  return (
    <View style={styles.deltaRow}>
      {!isZero && (
        <Ionicons
          name={good ? "arrow-up" : "arrow-down"}
          size={10}
          color={color}
        />
      )}
      <Text style={[styles.deltaText, { color }]}>
        {sign}
        {(pct * 100).toFixed(1)}%
      </Text>
    </View>
  );
}

export function GrossSalesCards({
  data,
  isLoading,
}: {
  data?: CommerceGrossSalesCards;
  isLoading: boolean;
}) {
  if (isLoading || !data) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {Array.from({ length: 4 }).map((_, i) => (
          <View key={i} style={styles.skeleton} />
        ))}
      </ScrollView>
    );
  }

  const cards = [
    {
      label: "Total Orders",
      value: new Intl.NumberFormat().format(data.totalOrders),
      delta: data.deltas.totalOrders,
      icon: "bag-outline" as const,
      iconColor: "#2563eb",
    },
    {
      label: "Fulfilled",
      value: new Intl.NumberFormat().format(data.fulfilledOrders),
      delta: data.deltas.fulfilledOrders,
      icon: "checkmark-circle-outline" as const,
      iconColor: "#16a34a",
    },
    {
      label: "On Hold",
      value: new Intl.NumberFormat().format(data.onHoldOrders),
      delta: data.deltas.onHoldOrders,
      icon: "pause-circle-outline" as const,
      iconColor: "#d97706",
      invertGood: true,
    },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {cards.map((c) => (
        <View key={c.label} style={styles.card}>
          <View style={styles.cardTop}>
            <Text style={styles.cardLabel} numberOfLines={1}>
              {c.label}
            </Text>
            <Ionicons name={c.icon} size={14} color={c.iconColor} />
          </View>
          <Text style={styles.cardValue} numberOfLines={1}>
            {c.value}
          </Text>
          <DeltaBadge delta={c.delta} invertGood={c.invertGood} />
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, gap: 10, paddingVertical: 4 },
  card: {
    width: 155,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e2ef",
    padding: 12,
    gap: 4,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardLabel: {
    fontSize: 11,
    color: "#8888a0",
    fontWeight: "500",
    flex: 1,
    marginRight: 4,
  },
  cardValue: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1a1a2e",
  },
  deltaRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  deltaText: { fontSize: 10, fontWeight: "700" },
  neutral: { fontSize: 10, color: "#8888a0" },
  skeleton: {
    width: 140,
    height: 90,
    backgroundColor: "#f4f4f8",
    borderRadius: 8,
  },
});
