import { View, Text, StyleSheet } from "react-native";
import type { TrafficSources } from "../hooks/use-web-insights";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";

function fmtPctSigned(p: number | null) {
  if (p === null) return "new";
  const sign = p > 0 ? "+" : "";
  return `${sign}${(p * 100).toFixed(0)}%`;
}

export function TrafficSourcesCard({
  data,
  isLoading,
}: {
  data?: TrafficSources | null;
  isLoading?: boolean;
}) {
  if (isLoading) {
    return <Card style={[styles.marginH, styles.skeleton]} />;
  }

  if (!data?.sources?.length) {
    return (
      <Card style={styles.marginH}>
        <Text style={styles.title}>Traffic sources</Text>
        <Text style={styles.empty}>
          No traffic source data for this period.
        </Text>
      </Card>
    );
  }

  return (
    <Card style={styles.marginH}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Traffic sources</Text>
        <Text style={styles.headerValue}>
          {data.total.toLocaleString()} visits
        </Text>
      </View>

      <View style={styles.list}>
        {data.sources.map((row) => {
          const delta = row.changePct;
          const good = delta !== null && delta > 0;
          const bad = delta !== null && delta < 0;
          return (
            <View key={row.source} style={styles.row}>
              <View style={styles.rowTop}>
                <Text style={styles.source} numberOfLines={1}>
                  {row.source}
                </Text>
                <View style={styles.rowRight}>
                  <Text
                    style={[
                      styles.delta,
                      good && styles.deltaGood,
                      bad && styles.deltaBad,
                    ]}
                  >
                    {fmtPctSigned(delta)}
                  </Text>
                  <Text style={styles.visits}>
                    {row.visits.toLocaleString()}
                  </Text>
                </View>
              </View>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    { width: `${Math.max(row.share * 100, 2)}%` },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  marginH: {
    marginHorizontal: 12,
  },
  skeleton: {
    height: 220,
    backgroundColor: Colors.muted,
    shadowOpacity: 0,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.foreground,
    letterSpacing: -0.2,
  },
  headerValue: {
    fontSize: 12,
    color: Colors.foregroundMuted,
    fontVariant: ["tabular-nums"],
  },
  list: {
    gap: 12,
  },
  row: {
    gap: 6,
  },
  rowTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 8,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  source: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
  },
  delta: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.placeholder,
    fontVariant: ["tabular-nums"],
  },
  deltaGood: {
    color: Colors.success,
  },
  deltaBad: {
    color: Colors.error,
  },
  visits: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    fontVariant: ["tabular-nums"],
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.muted,
    overflow: "hidden",
  },
  fill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  empty: {
    fontSize: 13,
    color: Colors.placeholder,
    paddingVertical: 16,
  },
});
