import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import type { Delta, FulfillmentStats } from "../types/extended-analytics.type";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";

function fmtPct(p: number | null) {
  if (p === null) return "—";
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

type CardConfig = {
  label: string;
  value: string;
  subvalue?: string;
  delta: Delta;
  iconName: string;
  iconColor: string;
  iconBg: string;
  invertGood?: boolean;
};

// Same tinted-card / white-tile pattern as every other stat card in
// Analytics (see MetricCard in sales-cards.tsx), and the same icon
// choices as admin's FulfillmentCards (Clock/CheckCircle2/Package) —
// this screen previously showed these three as plain label/value text
// with no icon and no delta, the odd ones out beside every other
// section on the tab.
function FulfillmentCard({
  label,
  value,
  subvalue,
  delta,
  iconName,
  iconColor,
  iconBg,
  invertGood,
}: CardConfig) {
  return (
    <Card style={[styles.card, { backgroundColor: iconBg }]} padded={false}>
      <View style={styles.cardInner}>
        <View style={styles.cardTop}>
          <View style={styles.iconBadge}>
            <Feather name={iconName as any} size={12} color={iconColor} />
          </View>
          <Text style={styles.cardLabel} numberOfLines={1}>
            {label}
          </Text>
        </View>

        <View style={styles.cardBottomRow}>
          <View style={styles.valueColumn}>
            <Text
              style={styles.cardValue}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {value}
            </Text>
            {subvalue ? (
              <Text style={styles.cardSubvalue} numberOfLines={1}>
                {subvalue}
              </Text>
            ) : null}
          </View>
          <DeltaBadge delta={delta} invertGood={invertGood} />
        </View>
      </View>
    </Card>
  );
}

function SkeletonCard() {
  return <Card style={styles.skeleton} />;
}

export function FulfillmentCards({
  data,
  isLoading,
}: {
  data?: FulfillmentStats;
  isLoading: boolean;
}) {
  if (isLoading || !data) {
    return (
      <View style={styles.grid}>
        {[0, 1, 2].map((i) => (
          <SkeletonCard key={i} />
        ))}
      </View>
    );
  }

  const avgHours = data.avgFulfillmentHours.current;
  const avgDisplay =
    avgHours < 24 ? `${avgHours.toFixed(1)}h` : `${(avgHours / 24).toFixed(1)}d`;

  const prevHours = data.avgFulfillmentHours.previous;
  const prevDisplay =
    prevHours < 24
      ? `${prevHours.toFixed(1)}h`
      : `${(prevHours / 24).toFixed(1)}d`;

  const cards: CardConfig[] = [
    {
      label: "Avg Fulfillment Time",
      value: avgDisplay,
      subvalue: `prev: ${prevDisplay}`,
      delta: data.avgFulfillmentHours,
      iconName: "clock",
      iconColor: Colors.warning,
      iconBg: Colors.warningLight,
      invertGood: true,
    },
    {
      label: "On-Time Rate",
      value: `${(data.onTimeRate.current * 100).toFixed(1)}%`,
      subvalue: "within 48h",
      delta: data.onTimeRate,
      iconName: "check-circle",
      iconColor: Colors.success,
      iconBg: Colors.successLight,
    },
    {
      label: "Orders Fulfilled",
      value: new Intl.NumberFormat().format(data.totalFulfilled.current),
      delta: data.totalFulfilled,
      iconName: "package",
      iconColor: Colors.info,
      iconBg: Colors.infoLight,
    },
  ];

  return (
    <View style={styles.grid}>
      {cards.map((c) => (
        <FulfillmentCard key={c.label} {...c} />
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
    flexBasis: "45%",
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
    backgroundColor: Colors.card,
  },
  cardLabel: {
    fontSize: 11,
    color: Colors.foregroundMuted,
    fontWeight: "500",
    flex: 1,
  },
  cardBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  valueColumn: {
    flexShrink: 1,
    gap: 1,
  },
  cardValue: {
    fontSize: 18,
    fontWeight: "500",
    color: Colors.foreground,
    letterSpacing: -0.2,
  },
  cardSubvalue: {
    fontSize: 10,
    color: Colors.foregroundMuted,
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
    flexBasis: "45%",
    flexGrow: 1,
    height: 90,
    backgroundColor: Colors.muted,
    shadowOpacity: 0,
  },
});
