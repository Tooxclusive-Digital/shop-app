import { View, Text, StyleSheet } from "react-native";
import type { ConversionFunnel, FunnelStep } from "../hooks/use-web-insights";

const STEP_LABELS: Record<FunnelStep["step"], string> = {
  visits: "Visits",
  add_to_cart: "Added to cart",
  begin_checkout: "Checkout",
  purchase: "Purchased",
};

// Ordinal ramp on the brand hue, light -> dark down the funnel
// (validated against the light surface in the web build of this chart)
const STEP_COLORS = ["#9a9afe", "#6f68fd", "#533afd", "#372a94"];

const PLOT_HEIGHT = 120;
const MIN_BAR = 4;

function fmtPct(n: number, digits = 1) {
  return `${(n * 100).toFixed(digits)}%`;
}

export function ConversionFunnelCard({
  data,
  isLoading,
}: {
  data?: ConversionFunnel | null;
  isLoading?: boolean;
}) {
  if (isLoading) {
    return <View style={[styles.card, styles.skeleton]} />;
  }

  const steps = data?.steps ?? [];
  const visits = steps[0]?.sessions ?? 0;

  if (!visits) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>Conversion funnel</Text>
        <Text style={styles.empty}>
          No funnel data yet — fills in once your storefront receives visits.
        </Text>
      </View>
    );
  }

  const barHeight = (sessions: number) =>
    Math.max((sessions / visits) * PLOT_HEIGHT, MIN_BAR);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Conversion funnel</Text>
        <Text style={styles.headerValue}>
          {fmtPct(data?.overallConversion ?? 0, 2)} overall
        </Text>
      </View>

      <View style={styles.plotRow}>
        {steps.map((s, i) => (
          <View key={s.step} style={styles.columnWrap}>
            {i > 0 && (
              <Text style={styles.rateLabel}>
                {fmtPct(s.rateFromPrevious, s.rateFromPrevious < 0.1 ? 1 : 0)}
              </Text>
            )}
            <View style={styles.column}>
              <Text style={styles.countLabel}>
                {s.sessions.toLocaleString()}
              </Text>
              <View
                style={[
                  styles.bar,
                  {
                    height: barHeight(s.sessions),
                    backgroundColor: STEP_COLORS[i],
                  },
                ]}
              />
            </View>
            <Text style={styles.stepLabel} numberOfLines={1}>
              {STEP_LABELS[s.step]}
            </Text>
          </View>
        ))}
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
    marginBottom: 12,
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
  plotRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  columnWrap: {
    flex: 1,
    alignItems: "center",
  },
  rateLabel: {
    fontSize: 10,
    color: "#8888a0",
    marginBottom: 2,
    fontVariant: ["tabular-nums"],
  },
  column: {
    width: "100%",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  countLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1a1a2e",
    marginBottom: 4,
    fontVariant: ["tabular-nums"],
  },
  bar: {
    width: "80%",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  stepLabel: {
    fontSize: 11,
    color: "#8888a0",
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f5",
    paddingTop: 6,
    width: "100%",
    textAlign: "center",
  },
  empty: {
    fontSize: 13,
    color: "#8888a0",
    paddingVertical: 16,
  },
});
