import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { fmtCompactMajor } from "@/shared/utils/format-naira";
import type {
  Delta,
  ExtendedSalesCards,
} from "../types/extended-analytics.type";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";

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
  const color = isZero ? Colors.placeholder : good ? Colors.success : Colors.error;

  return (
    <View style={styles.deltaRow}>
      {!isZero && (
        <Feather
          name={good ? "arrow-up" : "arrow-down"}
          size={10}
          color={color}
        />
      )}
      <Text style={[styles.deltaText, { color }]} numberOfLines={1}>
        {fmtPct(pct)}
      </Text>
    </View>
  );
}

export type SalesCardKey =
  | "grossSales"
  | "netSales"
  | "avgOrder"
  | "discounts"
  | "refunds"
  | "refundRate";

const ALL_SALES_CARD_KEYS: SalesCardKey[] = [
  "grossSales",
  "netSales",
  "avgOrder",
  "discounts",
  "refunds",
  "refundRate",
];

type CardConfig = {
  metricKey: SalesCardKey;
  label: string;
  value: string;
  delta: Delta;
  iconName: string;
  iconColor: string;
  iconBg: string;
  invertGood?: boolean;
  periodLabel: string;
};

function MetricCard({
  label,
  value,
  delta,
  iconName,
  iconColor,
  iconBg,
  invertGood,
  periodLabel,
}: CardConfig) {
  return (
    <Card style={styles.card} padded={false}>
      <View style={styles.cardInner}>
        {/* Icon badge + label */}
        <View style={styles.cardTop}>
          <View style={[styles.iconBadge, { backgroundColor: iconBg }]}>
            <Feather name={iconName as any} size={12} color={iconColor} />
          </View>
          <Text style={styles.cardLabel} numberOfLines={1}>
            {label}
          </Text>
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

        {/* Delta + period */}
        <View style={styles.cardBottomRow}>
          <DeltaBadge delta={delta} invertGood={invertGood} />
          <Text style={styles.cardPeriod} numberOfLines={1}>
            {periodLabel}
          </Text>
        </View>
      </View>
    </Card>
  );
}

function SkeletonCard() {
  return <Card style={styles.skeleton} />;
}

export function SalesCards({
  data,
  isLoading,
  periodLabel = "Last 30 days",
  metricKeys = ALL_SALES_CARD_KEYS,
}: {
  data?: ExtendedSalesCards;
  isLoading: boolean;
  periodLabel?: string;
  metricKeys?: SalesCardKey[];
}) {
  if (isLoading || !data) {
    return (
      <View style={styles.grid}>
        {metricKeys.map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </View>
    );
  }

  const allCards: CardConfig[] = [
    {
      metricKey: "grossSales",
      label: "Gross Sales",
      value: fmtCompactMajor(data.grossSalesMinor.current / 100),
      delta: data.grossSalesMinor,
      iconName: "bar-chart-2",
      iconColor: Colors.primary,
      iconBg: Colors.primaryMuted,
      periodLabel,
    },
    {
      metricKey: "netSales",
      label: "Net Sales",
      value: fmtCompactMajor(data.netSalesMinor.current / 100),
      delta: data.netSalesMinor,
      iconName: "shopping-bag",
      iconColor: Colors.chart2,
      iconBg: Colors.infoLight,
      periodLabel,
    },
    {
      metricKey: "avgOrder",
      label: "Avg Order",
      value: fmtCompactMajor(data.aov.current / 100),
      delta: data.aov,
      iconName: "trending-up",
      iconColor: Colors.success,
      iconBg: Colors.successLight,
      periodLabel,
    },
    {
      metricKey: "discounts",
      label: "Discounts",
      value: fmtCompactMajor(data.discountTotalMinor.current / 100),
      delta: data.discountTotalMinor,
      iconName: "tag",
      iconColor: Colors.warning,
      iconBg: Colors.warningLight,
      invertGood: true,
      periodLabel,
    },
    {
      metricKey: "refunds",
      label: "Refunds",
      value: new Intl.NumberFormat().format(data.refundedOrdersCount.current),
      delta: data.refundedOrdersCount,
      iconName: "alert-circle",
      iconColor: Colors.error,
      iconBg: Colors.errorLight,
      invertGood: true,
      periodLabel,
    },
    {
      metricKey: "refundRate",
      label: "Refund Rate",
      value: `${(data.refundRate.current * 100).toFixed(1)}%`,
      delta: data.refundRate,
      iconName: "refresh-cw",
      iconColor: Colors.error,
      iconBg: Colors.errorLight,
      invertGood: true,
      periodLabel,
    },
  ];

  const cards = allCards.filter((c) => metricKeys.includes(c.metricKey));

  return (
    <View style={styles.grid}>
      {cards.map((c) => (
        <MetricCard key={c.label} {...c} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    gap: 10,
  },
  card: {
    flexBasis: "47%",
    flexGrow: 1,
  },
  cardInner: {
    padding: 14,
    gap: 8,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  cardLabel: {
    fontSize: 11,
    color: Colors.foregroundMuted,
    fontWeight: "500",
    flex: 1,
  },
  cardValue: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.foreground,
    letterSpacing: -0.2,
  },
  cardBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  deltaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  deltaText: {
    fontSize: 11,
    fontWeight: "700",
  },
  neutral: {
    fontSize: 11,
    color: Colors.placeholder,
  },
  cardPeriod: {
    fontSize: 10,
    color: Colors.placeholder,
  },
  skeleton: {
    flexBasis: "47%",
    flexGrow: 1,
    height: 100,
    backgroundColor: Colors.muted,
    shadowOpacity: 0,
  },
});
