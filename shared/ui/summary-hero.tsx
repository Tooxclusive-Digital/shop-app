import { Fragment } from "react";
import {
  View,
  Text,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

export type SummaryFigure = {
  label: string;
  value: string;
  /** A short line under the value — a period, a count, a date. */
  note?: string;
  /** Change against the previous period, as a fraction (0.25 = +25%). */
  changePct?: number | null;
  /** A fall is the good direction (refunds, orders on hold). */
  invertGood?: boolean;
};

/** "+25.0%", "+280%", "+999%+" — one decimal only under 100%. */
export function formatChange(pct: number): string {
  const p = pct * 100;
  const sign = p > 0 ? "+" : "";
  if (Math.abs(p) >= 1000)
    return `${sign}${p > 0 ? "999" : "-999"}%+`.replace("+-", "-");
  return `${sign}${Math.abs(p) >= 100 ? p.toFixed(0) : p.toFixed(1)}%`;
}

function Change({
  pct,
  invertGood,
  size,
}: {
  pct: number;
  invertGood?: boolean;
  size: number;
}) {
  // White on the brand blue, not green/red (which don't read on it). A
  // good change is full white; a fall reads quieter, as admin's trend
  // badge greys out dips rather than alarming about them.
  const good = invertGood ? pct < 0 : pct > 0;
  const flat = pct === 0;
  const color = flat || !good ? "rgba(255,255,255,0.62)" : "#fff";
  return (
    <View style={styles.change}>
      {!flat ? (
        <Feather
          name={pct > 0 ? "arrow-up-right" : "arrow-down-right"}
          size={size}
          color={color}
        />
      ) : null}
      <Text style={[styles.changeText, { color, fontSize: size + 1 }]}>
        {formatChange(pct)}
      </Text>
    </View>
  );
}

/**
 * A screen's money (or main count) at a glance, on the brand colour so it
 * reads as the point of the screen: one figure large, up to three
 * supporting figures in a lighter band underneath. First built for the
 * Wallet; one per screen at most — the rest of the screen stays quiet.
 */
export function SummaryHero({
  lead,
  stats = [],
  loading,
  style,
}: {
  lead: SummaryFigure;
  stats?: SummaryFigure[];
  /** Placeholder bars in place of the figures, on the same blue card. */
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.card, style]}>
      <Text style={styles.leadLabel}>{lead.label}</Text>
      {loading ? (
        <View style={[styles.bar, styles.leadBar]} />
      ) : (
        <>
          <Text style={styles.leadValue} numberOfLines={1} adjustsFontSizeToFit>
            {lead.value}
          </Text>
          {lead.note || lead.changePct != null ? (
            <View style={styles.leadMeta}>
              {lead.changePct != null ? (
                <Change
                  pct={lead.changePct}
                  invertGood={lead.invertGood}
                  size={12}
                />
              ) : null}
              {lead.note ? (
                <Text style={styles.leadNote} numberOfLines={1}>
                  {lead.note}
                </Text>
              ) : null}
            </View>
          ) : null}
        </>
      )}

      {stats.length > 0 ? (
        <View style={styles.band}>
          {stats.map((s, i) => (
            <Fragment key={s.label}>
              {i > 0 ? <View style={styles.divider} /> : null}
              <View style={styles.stat}>
                <Text style={styles.statLabel} numberOfLines={1}>
                  {s.label}
                </Text>
                {loading ? (
                  <View style={[styles.bar, styles.statBar]} />
                ) : (
                  <>
                    <Text
                      style={styles.statValue}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {s.value}
                    </Text>
                    {s.changePct != null ? (
                      <Change
                        pct={s.changePct}
                        invertGood={s.invertGood}
                        size={10}
                      />
                    ) : null}
                    {s.note ? (
                      <Text style={styles.statNote} numberOfLines={1}>
                        {s.note}
                      </Text>
                    ) : null}
                  </>
                )}
              </View>
            </Fragment>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    padding: 20,
    gap: 4,
    borderRadius: 18,
    backgroundColor: Colors.primary,
  },
  leadLabel: { fontSize: 13, color: "rgba(255,255,255,0.78)" },
  leadValue: {
    fontSize: 32,
    fontWeight: "600",
    color: "#fff",
    letterSpacing: -0.5,
    fontVariant: ["tabular-nums"],
  },
  leadMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  leadNote: { flexShrink: 1, fontSize: 12, color: "rgba(255,255,255,0.72)" },
  band: {
    flexDirection: "row",
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  stat: { flex: 1, paddingHorizontal: 12, gap: 2 },
  divider: { width: 1, backgroundColor: "rgba(255,255,255,0.18)" },
  statLabel: { fontSize: 12, color: "rgba(255,255,255,0.72)" },
  statValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    fontVariant: ["tabular-nums"],
  },
  statNote: { fontSize: 11, color: "rgba(255,255,255,0.6)" },
  change: { flexDirection: "row", alignItems: "center", gap: 2 },
  changeText: { fontWeight: "600" },
  bar: { borderRadius: 6, backgroundColor: "rgba(255,255,255,0.16)" },
  leadBar: { height: 34, width: "55%", marginVertical: 4 },
  statBar: { height: 18, width: "70%", marginTop: 2 },
});
