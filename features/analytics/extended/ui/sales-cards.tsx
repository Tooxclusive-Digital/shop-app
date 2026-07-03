import { View, Text, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fmtCompactMajor } from "@/shared/utils/format-naira";
import type {
  Delta,
  ExtendedSalesCards,
} from "../types/extended-analytics.type";

function fmtPct(p: number | null) {
  if (p === null) return "—";
  if (Math.abs(p * 100) > 999) return `${p > 0 ? "+" : "-"}999%+`;
  const sign = p > 0 ? "+" : "";
  return `${sign}${(p * 100).toFixed(1)}%`;
}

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

  return (
    <View style={styles.deltaRow}>
      {!isZero && (
        <Ionicons
          name={good ? "arrow-up" : "arrow-down"}
          size={9}
          color={color}
        />
      )}
      <Text style={[styles.deltaText, { color }]} numberOfLines={1}>
        {fmtPct(pct)}
      </Text>
    </View>
  );
}

type CardConfig = {
  label: string;
  value: string;
  delta: Delta;
  iconName: string;
  iconColor: string;
  invertGood?: boolean;
  prevLabel: string;
};

function MetricCard({
  label,
  value,
  delta,
  iconName,
  iconColor,
  invertGood,
  prevLabel,
}: CardConfig) {
  return (
    <View style={styles.card}>
      {/* Label + icon */}
      <View style={styles.cardTop}>
        <Text style={styles.cardLabel} numberOfLines={1}>
          {label}
        </Text>
        <Ionicons name={iconName as any} size={13} color={iconColor} />
      </View>

      {/* Value */}
      <Text
        style={styles.cardValue}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {value}
      </Text>

      {/* Delta */}
      <DeltaBadge delta={delta} invertGood={invertGood} />

      {/* Prev */}
      <Text style={styles.cardPrev} numberOfLines={1}>
        vs {prevLabel}
      </Text>
    </View>
  );
}

function SkeletonCard() {
  return <View style={styles.skeleton} />;
}

export function SalesCards({
  data,
  isLoading,
}: {
  data?: ExtendedSalesCards;
  isLoading: boolean;
}) {
  if (isLoading || !data) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </ScrollView>
    );
  }

  const cards: CardConfig[] = [
    {
      label: "Gross Sales",
      value: fmtCompactMajor(data.grossSalesMinor.current / 100),
      delta: data.grossSalesMinor,
      iconName: "cash-outline",
      iconColor: "#7c3aed",
      prevLabel: fmtCompactMajor(data.grossSalesMinor.previous / 100),
    },
    {
      label: "Net Sales",
      value: fmtCompactMajor(data.netSalesMinor.current / 100),
      delta: data.netSalesMinor,
      iconName: "bag-outline",
      iconColor: "#2563eb",
      prevLabel: fmtCompactMajor(data.netSalesMinor.previous / 100),
    },
    {
      label: "Avg Order",
      value: fmtCompactMajor(data.aov.current / 100),
      delta: data.aov,
      iconName: "trending-up-outline",
      iconColor: "#0891b2",
      prevLabel: fmtCompactMajor(data.aov.previous / 100),
    },
    {
      label: "Discounts",
      value: fmtCompactMajor(data.discountTotalMinor.current / 100),
      delta: data.discountTotalMinor,
      iconName: "pricetag-outline",
      iconColor: "#d97706",
      invertGood: true,
      prevLabel: fmtCompactMajor(data.discountTotalMinor.previous / 100),
    },
    {
      label: "Refunds",
      value: new Intl.NumberFormat().format(data.refundedOrdersCount.current),
      delta: data.refundedOrdersCount,
      iconName: "alert-circle-outline",
      iconColor: "#e11d48",
      invertGood: true,
      prevLabel: new Intl.NumberFormat().format(
        data.refundedOrdersCount.previous,
      ),
    },
    {
      label: "Refund Rate",
      value: `${(data.refundRate.current * 100).toFixed(1)}%`,
      delta: data.refundRate,
      iconName: "refresh-outline",
      iconColor: "#db2777",
      invertGood: true,
      prevLabel: `${(data.refundRate.previous * 100).toFixed(1)}%`,
    },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {cards.map((c) => (
        <MetricCard key={c.label} {...c} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 16,
    gap: 10,
    paddingVertical: 4,
  },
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
    marginBottom: 2,
  },
  cardLabel: {
    fontSize: 10,
    color: "#8888a0",
    fontWeight: "500",
    flex: 1,
    marginRight: 4,
  },
  cardValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1a1a2e",
  },
  deltaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  deltaText: {
    fontSize: 10,
    fontWeight: "700",
  },
  neutral: {
    fontSize: 10,
    color: "#8888a0",
  },
  cardPrev: {
    fontSize: 9,
    color: "#8888a0",
  },
  skeleton: {
    width: 155,
    height: 100,
    backgroundColor: "#f4f4f8",
    borderRadius: 8,
  },
});
