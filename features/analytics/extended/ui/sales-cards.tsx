import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import type {
  Delta,
  ExtendedSalesCards,
} from "../types/extended-analytics.type";
import { Card } from "@/shared/ui/card";
import { ErrorState } from "@/shared/ui/error-state";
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
  const color = isZero
    ? Colors.placeholder
    : good
      ? Colors.success
      : Colors.error;

  return (
    <View style={styles.deltaRow}>
      {!isZero && (
        <Feather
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
};

function MetricCard({
  label,
  value,
  delta,
  iconName,
  iconColor,
  iconBg,
  invertGood,
}: CardConfig) {
  // Tints the CARD, not the icon tile — see admin's statCardBg/
  // statCardIconTile split (analytics-overview-cards.tsx). A tinted
  // tile on the card's own plain white body was the only thing
  // carrying colour before; the wash now lives on the card and the
  // tile stays plain white, matching Home's summary cards.
  return (
    <Card style={[styles.card, { backgroundColor: iconBg }]} padded={false}>
      <View style={styles.cardInner}>
        {/* Two levels, not three: the period ("Last 30 days") was identical on
            every card and already stated by the range selector above, so the
            delta moves up here and that row disappears. */}
        <View style={styles.cardTop}>
          <View style={styles.iconBadge}>
            <Feather name={iconName as any} size={12} color={iconColor} />
          </View>
          <Text style={styles.cardLabel} numberOfLines={1}>
            {label}
          </Text>
        </View>

        <View style={styles.cardBottomRow}>
          <Text
            style={styles.cardValue}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {value}
          </Text>
          <DeltaBadge delta={delta} invertGood={invertGood} />
        </View>
      </View>
    </Card>
  );
}

function SkeletonCard() {
  return <Card style={styles.skeleton} />;
}

/** True when there's anything worth showing — used by the parent to decide
 * whether to render the section at all. */
export function hasSalesData(data?: ExtendedSalesCards): boolean {
  if (!data) return false;
  return (
    data.grossSalesMinor.current !== 0 ||
    data.netSalesMinor.current !== 0 ||
    data.aov.current !== 0
  );
}

export function SalesCards({
  data,
  isLoading,
  isError,
  onRetry,
  metricKeys = ALL_SALES_CARD_KEYS,
}: {
  data?: ExtendedSalesCards;
  isLoading: boolean;
  isError?: boolean;
  onRetry?: () => void;
  metricKeys?: SalesCardKey[];
}) {
  const { compact } = useFormatMoney();
  if (isLoading) {
    return (
      <View style={styles.grid}>
        {metricKeys.map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </View>
    );
  }

  // A failed fetch used to fall through to the skeleton branch, leaving the
  // grid stuck in a permanent loading state that looked identical to a slow
  // network.
  if (isError || !data) {
    return (
      <ErrorState
        title="Couldn't load revenue"
        description="Check your connection and try again."
        onRetry={onRetry}
      />
    );
  }

  // Nothing sold yet: render nothing rather than four ₦0.00 cards or an
  // empty-state panel. hasSalesData() lets the parent drop the section
  // heading too, so there's no orphaned label left behind.
  if (!hasSalesData(data)) return null;

  const allCards: CardConfig[] = [
    {
      metricKey: "grossSales",
      label: "Gross Sales",
      value: compact(data.grossSalesMinor.current / 100),
      delta: data.grossSalesMinor,
      iconName: "bar-chart-2",
      iconColor: Colors.primary,
      iconBg: Colors.primaryMuted,
    },
    {
      metricKey: "netSales",
      label: "Net Sales",
      value: compact(data.netSalesMinor.current / 100),
      delta: data.netSalesMinor,
      iconName: "shopping-bag",
      iconColor: Colors.chart2,
      iconBg: Colors.infoLight,
    },
    {
      metricKey: "avgOrder",
      label: "Avg Order",
      value: compact(data.aov.current / 100),
      delta: data.aov,
      iconName: "trending-up",
      iconColor: Colors.success,
      iconBg: Colors.successLight,
    },
    {
      metricKey: "discounts",
      label: "Discounts",
      value: compact(data.discountTotalMinor.current / 100),
      delta: data.discountTotalMinor,
      iconName: "tag",
      iconColor: Colors.warning,
      iconBg: Colors.warningLight,
      invertGood: true,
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
    gap: 6,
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
    // Plain white, not tinted — the card body carries the tint now (see
    // MetricCard's comment above).
    backgroundColor: Colors.card,
  },
  cardLabel: {
    fontSize: 11,
    color: Colors.foregroundMuted,
    fontWeight: "500",
    flex: 1,
  },
  // Clear of its 11px label so revenue reads as the headline, without
  // running to the card edge on longer figures like ₦233.0K.
  cardValue: {
    flexShrink: 1,
    fontSize: 18,
    fontWeight: "500",
    color: Colors.foreground,
    letterSpacing: -0.2,
  },
  cardBottomRow: {
    flexDirection: "row",
    // Baseline-ish alignment: the value is much larger than the delta, so
    // centering keeps the arrow visually tied to the number.
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  deltaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  deltaText: {
    fontSize: 9,
    fontWeight: "500",
  },
  neutral: {
    fontSize: 9,
    color: Colors.placeholder,
  },
  skeleton: {
    flexBasis: "47%",
    flexGrow: 1,
    // Tracks the loaded card's height (padding + icon row + value row) so
    // the grid doesn't jump when data arrives.
    height: 79,
    backgroundColor: Colors.muted,
    shadowOpacity: 0,
  },
});
