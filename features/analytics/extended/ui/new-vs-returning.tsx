import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import type { NewVsReturningRow } from "../types/extended-analytics.type";
import { Colors } from "@/shared/constants/colors";

const BAR_HEIGHT = 180;

const COLORS = {
  new: Colors.primary,
  returning: Colors.info,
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

  const summaryCards = [
    {
      label: "New Customers",
      value: new Intl.NumberFormat().format(totalNew),
      color: COLORS.new,
    },
    {
      label: "Returning",
      value: new Intl.NumberFormat().format(totalReturning),
      color: COLORS.returning,
    },
    {
      label: "New Revenue",
      value: fromMinor(totalRevNew),
      color: COLORS.new,
    },
    {
      label: "Returning Revenue",
      value: fromMinor(totalRevReturning),
      color: COLORS.returning,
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
          <View key={c.label} style={styles.summaryCard}>
            <View style={[styles.summaryDot, { backgroundColor: c.color }]} />
            <Text style={styles.summaryLabel}>{c.label}</Text>
            <Text style={styles.summaryValue}>{c.value}</Text>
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
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e2ef",
    padding: 12,
    gap: 4,
  },
  summaryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  summaryLabel: {
    fontSize: 11,
    color: "#8888a0",
    fontWeight: "500",
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a2e",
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
