import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import type { NewVsReturningRow } from "../types/extended-analytics.type";
import { Colors } from "@/shared/constants/colors";

const BAR_HEIGHT = 180;

const COLORS = {
  new: Colors.primary,
  returning: Colors.info,
};

// Light backgrounds for the two series above, one per COLORS entry —
// same role as Colors.primaryMuted/infoLight elsewhere, kept local
// since these two specific tints (matched exactly to the bar colours
// above) aren't reused past this screen.
const TINTS = {
  new: Colors.primaryMuted,
  returning: Colors.infoLight,
};

export function NewVsReturning({
  data,
  isLoading,
}: {
  data?: NewVsReturningRow[];
  isLoading: boolean;
}) {
  const { fromMinor } = useFormatMoney();
  // Live width — stays correct through rotation/Split View.
  const { width: windowWidth } = useWindowDimensions();
  const WIDTH = windowWidth - 64;
  if (isLoading) {
    return (
      <View style={styles.wrapper}>
        <View style={styles.skeletonGrid}>
          {Array.from({ length: 4 }).map((_, i) => (
            <View key={i} style={styles.skeletonCard} />
          ))}
        </View>
        <View style={styles.skeletonChart} />
      </View>
    );
  }

  if (!data?.length) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>No customer data for this period.</Text>
      </View>
    );
  }

  const totalNew = data.reduce((s, r) => s + r.newCustomers, 0);
  const totalReturning = data.reduce((s, r) => s + r.returningCustomers, 0);
  const totalRevNew = data.reduce((s, r) => s + r.newRevenue, 0);
  const totalRevReturning = data.reduce((s, r) => s + r.returningRevenue, 0);

  // Icon + tinted-card pattern, matching every other stat card in
  // Analytics (see MetricCard in sales-cards.tsx). New/returning share
  // their colour with the bar chart directly below — "New Customers"
  // and "New Revenue" are the same series, not two different metrics,
  // so tying them to one colour (rather than the four separate hues
  // admin's version uses) ties the cards to the legend underneath them.
  const summaryCards = [
    {
      label: "New Customers",
      value: new Intl.NumberFormat().format(totalNew),
      icon: "user-plus" as const,
      color: COLORS.new,
      tint: TINTS.new,
    },
    {
      label: "Returning",
      value: new Intl.NumberFormat().format(totalReturning),
      icon: "users" as const,
      color: COLORS.returning,
      tint: TINTS.returning,
    },
    {
      label: "New Revenue",
      value: fromMinor(totalRevNew),
      icon: "dollar-sign" as const,
      color: COLORS.new,
      tint: TINTS.new,
    },
    {
      label: "Returning Revenue",
      value: fromMinor(totalRevReturning),
      icon: "dollar-sign" as const,
      color: COLORS.returning,
      tint: TINTS.returning,
    },
  ];

  // Show last 14 data points max for readability
  const chartData = data.slice(-14);
  const maxVal = Math.max(
    ...chartData.map((r) => r.newCustomers + r.returningCustomers),
    1,
  );
  const barWidth = Math.max(WIDTH / chartData.length - 6, 8);

  return (
    <View style={styles.wrapper}>
      {/* Summary cards */}
      <View style={styles.grid}>
        {summaryCards.map((c) => (
          <View
            key={c.label}
            style={[styles.summaryCard, { backgroundColor: c.tint }]}
          >
            <View style={styles.summaryTop}>
              <Text style={styles.summaryLabel} numberOfLines={1}>
                {c.label}
              </Text>
              <View style={styles.iconBadge}>
                <Feather name={c.icon} size={12} color={c.color} />
              </View>
            </View>
            <Text style={styles.summaryValue} numberOfLines={1}>
              {c.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Stacked bar chart */}
      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>New vs Returning</Text>

        {/* Legend */}
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.new }]} />
            <Text style={styles.legendText}>New</Text>
          </View>
          <View style={styles.legendItem}>
            <View
              style={[styles.legendDot, { backgroundColor: COLORS.returning }]}
            />
            <Text style={styles.legendText}>Returning</Text>
          </View>
        </View>

        {/* Bars */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.barsContainer}>
            <View style={[styles.bars, { height: BAR_HEIGHT }]}>
              {chartData.map((point, i) => {
                const totalHeight =
                  ((point.newCustomers + point.returningCustomers) / maxVal) *
                  BAR_HEIGHT;
                const newHeight =
                  totalHeight > 0
                    ? (point.newCustomers /
                        (point.newCustomers + point.returningCustomers)) *
                      totalHeight
                    : 0;
                const retHeight = totalHeight - newHeight;

                return (
                  <View key={i} style={[styles.barGroup, { width: barWidth }]}>
                    <View style={styles.barStack}>
                      {/* Returning (bottom) */}
                      <View
                        style={[
                          styles.barSegment,
                          {
                            height: Math.max(retHeight, 1),
                            backgroundColor: COLORS.returning,
                            borderTopLeftRadius: 0,
                            borderTopRightRadius: 0,
                          },
                        ]}
                      />
                      {/* New (top) */}
                      <View
                        style={[
                          styles.barSegment,
                          {
                            height: Math.max(newHeight, 1),
                            backgroundColor: COLORS.new,
                            borderTopLeftRadius: 4,
                            borderTopRightRadius: 4,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>

            {/* X axis labels — show every 3rd */}
            <View style={styles.xAxis}>
              {chartData.map((point, i) => (
                <View key={i} style={[styles.xLabel, { width: barWidth }]}>
                  {i % 3 === 0 && (
                    <Text style={styles.xLabelText} numberOfLines={1}>
                      {new Date(point.period).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 16 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    minWidth: "45%",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    padding: 12,
    gap: 6,
  },
  summaryTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  iconBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    // Plain white, not tinted — the card body carries the tint (see
    // summaryCards' comment above).
    backgroundColor: Colors.card,
  },
  summaryLabel: {
    fontSize: 11,
    color: Colors.foregroundMuted,
    fontWeight: "500",
    flex: 1,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.foreground,
  },
  chartCard: {
    marginHorizontal: 12,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e2ef",
    padding: 16,
    gap: 12,
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a2e",
  },
  legend: {
    flexDirection: "row",
    gap: 16,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    color: "#4b4b6b",
    fontWeight: "500",
  },
  barsContainer: {
    gap: 4,
  },
  bars: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
  },
  barGroup: {
    alignItems: "center",
    justifyContent: "flex-end",
  },
  barStack: {
    width: "100%",
    alignItems: "stretch",
    justifyContent: "flex-end",
  },
  barSegment: {
    width: "100%",
  },
  xAxis: {
    flexDirection: "row",
    gap: 4,
    marginTop: 4,
  },
  xLabel: {
    alignItems: "center",
  },
  xLabelText: {
    fontSize: 9,
    color: "#8888a0",
  },
  skeletonGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    gap: 10,
  },
  skeletonCard: {
    flex: 1,
    minWidth: "45%",
    height: 80,
    backgroundColor: "#f4f4f8",
    borderRadius: 8,
  },
  skeletonChart: {
    marginHorizontal: 12,
    height: 220,
    backgroundColor: "#f4f4f8",
    borderRadius: 8,
  },
  empty: { paddingHorizontal: 16 },
  emptyText: { fontSize: 13, color: "#8888a0" },
});
