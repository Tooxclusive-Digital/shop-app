import { View, Text, StyleSheet } from "react-native";
import type { ConversionFunnel, FunnelStep } from "../hooks/use-web-insights";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";

const STEP_LABELS: Record<FunnelStep["step"], string> = {
  visits: "Visits",
  add_to_cart: "Added to cart",
  begin_checkout: "Checkout",
  purchase: "Purchased",
};

// Ordinal ramp on the brand hue, light -> dark down the funnel
// (validated against the light surface in the web build of this chart)
// Brand-blue shades, lightest to darkest down the funnel — not violet,
// which sat outside the palette.
const STEP_COLORS = ["#9dbde3", "#5b8fcc", "#2a6db5", "#0050a3"];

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
    return <Card style={[styles.marginH, styles.skeleton]} />;
  }

  const steps = data?.steps ?? [];
  const visits = steps[0]?.sessions ?? 0;

  if (!visits) {
    return (
      <Card style={styles.marginH}>
        <Text style={styles.title}>Conversion funnel</Text>
        <Text style={styles.empty}>
          No funnel data yet — fills in once your storefront receives visits.
        </Text>
      </Card>
    );
  }

  const barHeight = (sessions: number) =>
    Math.max((sessions / visits) * PLOT_HEIGHT, MIN_BAR);

  return (
    <Card style={styles.marginH}>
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
    marginBottom: 14,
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
    color: Colors.placeholder,
    marginBottom: 2,
    fontVariant: ["tabular-nums"],
  },
  column: {
    width: "100%",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  countLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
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
    color: Colors.foregroundMuted,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    paddingTop: 6,
    width: "100%",
    textAlign: "center",
  },
  empty: {
    fontSize: 13,
    color: Colors.placeholder,
    paddingVertical: 16,
  },
});
