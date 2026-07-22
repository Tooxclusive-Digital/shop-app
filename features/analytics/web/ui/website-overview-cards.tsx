import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import type { DashboardOverview } from "../hooks/use-dashboard-overview";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

function fmtPct01(n01: number) {
  const pct = Math.max(0, Math.min(1, n01)) * 100;
  return `${pct.toFixed(1)}%`;
}

function fmtPctSigned(p: number | null) {
  if (p === null) return "—";
  const sign = p > 0 ? "+" : "";
  return `${sign}${(p * 100).toFixed(1)}%`;
}

function DeltaBadge({
  pct,
  invertGood,
}: {
  pct: number | null;
  invertGood?: boolean;
}) {
  if (pct === null) return <Text style={styles.neutral}>—</Text>;

  const good = invertGood ? pct < 0 : pct > 0;
  const isZero = pct === 0;
  const color = isZero ? Colors.placeholder : good ? Colors.success : Colors.error;

  return (
    <View style={styles.deltaRow}>
      {!isZero && (
        <Feather
          name={good ? "arrow-up" : "arrow-down"}
          size={11}
          color={color}
        />
      )}
      <Text style={[styles.deltaText, { color }]} numberOfLines={1}>
        {fmtPctSigned(pct)}
      </Text>
    </View>
  );
}

export type WebsiteCardKey =
  | "pageViews"
  | "visits"
  | "pagesPerVisit"
  | "bounceRate";

const ALL_WEBSITE_CARD_KEYS: WebsiteCardKey[] = [
  "pageViews",
  "visits",
  "pagesPerVisit",
  "bounceRate",
];

type CardConfig = {
  metricKey: WebsiteCardKey;
  label: string;
  value: string;
  deltaPct: number | null;
  iconName: string;
  iconColor: string;
  iconBg: string;
  invertGood?: boolean;
};

function StatCard({
  label,
  value,
  deltaPct,
  iconName,
  iconColor,
  iconBg,
  invertGood,
}: CardConfig) {
  return (
    <Card style={styles.card} padded={false}>
      <View style={styles.cardInner}>
        <View style={styles.cardTop}>
          <View style={[styles.iconBadge, { backgroundColor: iconBg }]}>
            <Feather name={iconName as any} size={12} color={iconColor} />
          </View>
          <Text style={styles.cardLabel} numberOfLines={1}>
            {label}
          </Text>
        </View>

        <Text
          style={styles.cardValue}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {value}
        </Text>

        <DeltaBadge pct={deltaPct} invertGood={invertGood} />
      </View>
    </Card>
  );
}

function SkeletonCard() {
  return <Card style={styles.skeleton} />;
}

export function WebsiteOverviewCards({
  data,
  isLoading,
  metricKeys = ALL_WEBSITE_CARD_KEYS,
}: {
  data?: DashboardOverview | null;
  isLoading?: boolean;
  metricKeys?: WebsiteCardKey[];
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
      metricKey: "pageViews",
      label: "Page views",
      value: fmtInt(data.pageViews),
      deltaPct: data.deltas?.pageViews?.changePct ?? null,
      iconName: "eye",
      iconColor: Colors.primary,
      iconBg: Colors.primaryMuted,
    },
    {
      metricKey: "visits",
      label: "Visits",
      value: fmtInt(data.visits),
      deltaPct: data.deltas?.visits?.changePct ?? null,
      iconName: "users",
      iconColor: Colors.chart2,
      iconBg: Colors.infoLight,
    },
    {
      metricKey: "pagesPerVisit",
      label: "Pages / visit",
      value: data.pagesPerVisit.toFixed(2),
      deltaPct: data.deltas?.pagesPerVisit?.changePct ?? null,
      iconName: "layers",
      iconColor: Colors.success,
      iconBg: Colors.successLight,
    },
    {
      metricKey: "bounceRate",
      label: "Bounce rate",
      value: fmtPct01(data.bounceRate),
      deltaPct: data.deltas?.bounceRate?.changePct ?? null,
      iconName: "corner-down-left",
      iconColor: Colors.warning,
      iconBg: Colors.warningLight,
      invertGood: true,
    },
  ];

  const cards = allCards.filter((c) => metricKeys.includes(c.metricKey));

  return (
    <View style={styles.grid}>
      {cards.map((c) => (
        <StatCard key={c.label} {...c} />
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
  skeleton: {
    flexBasis: "47%",
    flexGrow: 1,
    height: 88,
    backgroundColor: Colors.muted,
    shadowOpacity: 0,
  },
});
