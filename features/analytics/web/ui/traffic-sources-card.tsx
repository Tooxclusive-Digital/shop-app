import { View, Text, StyleSheet } from "react-native";
import type { TrafficSources } from "../hooks/use-web-insights";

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
    return <View style={[styles.card, styles.skeleton]} />;
  }

  if (!data?.sources?.length) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>Traffic sources</Text>
        <Text style={styles.empty}>
          No traffic source data for this period.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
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
  skeleton: {
    height: 220,
    backgroundColor: "#f4f4f8",
    borderColor: "#f4f4f8",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1a1a2e",
  },
  headerValue: {
    fontSize: 12,
    color: "#8888a0",
    fontVariant: ["tabular-nums"],
  },
  list: {
    gap: 10,
  },
  row: {
    gap: 5,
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
    color: "#1a1a2e",
  },
  delta: {
    fontSize: 11,
    fontWeight: "700",
    color: "#8888a0",
    fontVariant: ["tabular-nums"],
  },
  deltaGood: {
    color: "#16a34a",
  },
  deltaBad: {
    color: "#dc2626",
  },
  visits: {
    fontSize: 13,
    color: "#55556b",
    fontVariant: ["tabular-nums"],
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "#f4f4f8",
    overflow: "hidden",
  },
  fill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "#533afd",
  },
  empty: {
    fontSize: 13,
    color: "#8888a0",
    paddingVertical: 16,
  },
});
