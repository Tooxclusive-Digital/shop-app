import { View, Text, StyleSheet } from "react-native";
import { useAuthStore } from "@/shared/store/auth-store";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useCommerceOrdersByChannel } from "../../commerce/hooks/use-commerce-overview";
import { useChartRange } from "../../core/hooks/use-preset-range";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { Colors } from "@/shared/constants/colors";

const CHANNEL_COLORS: Record<string, string> = {
  online: Colors.primary,
  pos: Colors.info,
  manual: Colors.warning,
  unknown: Colors.placeholder,
};

export function ChannelBreakdown() {
  const { session } = useAuthStore();
  const { activeStoreId } = useStoreScope();
  const { fromMinor } = useFormatMoney();
  const range = useChartRange("30d");

  const { data = [], isLoading } = useCommerceOrdersByChannel(
    { ...range, storeId: activeStoreId, metric: "revenue" },
    session,
  );

  const totalRevenue = data.reduce(
    (s, r) => s + Number(r.revenueMinor ?? r.value ?? 0),
    0,
  );

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Sales by channel</Text>
      <Text style={styles.subtitle}>Last 30 days</Text>

      {isLoading ? (
        <View style={styles.skeletonWrap}>
          {Array.from({ length: 3 }).map((_, i) => (
            <View key={i} style={styles.skeleton} />
          ))}
        </View>
      ) : !data.length ? (
        <Text style={styles.empty}>No channel data yet.</Text>
      ) : (
        <View style={styles.list}>
          {/* Stacked bar */}
          <View style={styles.stackedBar}>
            {data.map((r) => {
              const key = r.channel?.toLowerCase() ?? "unknown";
              const pct =
                totalRevenue > 0
                  ? (Number(r.revenueMinor ?? r.value ?? 0) / totalRevenue) *
                    100
                  : 0;
              return (
                <View
                  key={key}
                  style={[
                    styles.stackSegment,
                    {
                      width: `${pct}%`,
                      backgroundColor: CHANNEL_COLORS[key] ?? "#8888a0",
                    },
                  ]}
                />
              );
            })}
          </View>

          {/* Legend rows */}
          {data.map((r) => {
            const key = r.channel?.toLowerCase() ?? "unknown";
            const revenue = Number(r.revenueMinor ?? r.value ?? 0);
            const pct = totalRevenue > 0 ? (revenue / totalRevenue) * 100 : 0;

            return (
              <View key={key} style={styles.row}>
                <View style={styles.rowLeft}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: CHANNEL_COLORS[key] ?? "#8888a0" },
                    ]}
                  />
                  <Text style={styles.channelLabel}>{r.label ?? key}</Text>
                </View>
                <View style={styles.rowRight}>
                  <Text style={styles.channelValue}>
                    {fromMinor(revenue)}
                  </Text>
                  <Text style={styles.channelPct}>{pct.toFixed(0)}%</Text>
                </View>
              </View>
            );
          })}

          {/* Total */}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>
              {fromMinor(totalRevenue)}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 12,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e2ef",
    padding: 16,
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1a1a2e",
  },
  subtitle: {
    fontSize: 12,
    color: "#8888a0",
    marginBottom: 12,
  },
  stackedBar: {
    flexDirection: "row",
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    backgroundColor: "#f4f4f8",
    marginBottom: 16,
  },
  stackSegment: {
    height: "100%",
  },
  list: {
    gap: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  channelLabel: {
    fontSize: 13,
    color: "#4b4b6b",
    fontWeight: "500",
    textTransform: "capitalize",
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  channelValue: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1a1a2e",
  },
  channelPct: {
    fontSize: 12,
    color: "#8888a0",
    width: 36,
    textAlign: "right",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f4f4f8",
    marginTop: 4,
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1a1a2e",
  },
  totalValue: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1a1a2e",
  },
  skeletonWrap: { gap: 8 },
  skeleton: {
    height: 36,
    backgroundColor: "#f4f4f8",
    borderRadius: 8,
  },
  empty: {
    fontSize: 13,
    color: "#8888a0",
    paddingVertical: 12,
  },
});
