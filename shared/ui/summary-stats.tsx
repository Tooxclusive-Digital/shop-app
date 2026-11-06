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
import { formatChange, type SummaryFigure } from "./summary-hero";

function Change({
  pct,
  invertGood,
  size,
}: {
  pct: number;
  invertGood?: boolean;
  size: number;
}) {
  // Green for a good change; a fall reads grey rather than red, as admin's
  // trend badge greys out dips instead of alarming about them.
  const good = invertGood ? pct < 0 : pct > 0;
  const color = pct !== 0 && good ? Colors.success : Colors.foregroundMuted;
  return (
    <View style={styles.change}>
      {pct !== 0 ? (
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
 * A screen's headline figure and up to three supporting ones, flat on the
 * page: the lead large, the rest in a strip under a hairline. Same props as
 * SummaryHero, whose blue card is kept for Overview and the order page
 * only (redesign, 2026-11-06); every other screen uses this.
 */
export function SummaryStats({
  lead,
  stats = [],
  loading,
  style,
}: {
  lead: SummaryFigure;
  stats?: SummaryFigure[];
  /** Placeholder bars in place of the figures. */
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.wrap, style]}>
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
        <View style={styles.strip}>
          {stats.map((s, i) => (
            <Fragment key={s.label}>
              {i > 0 ? <View style={styles.divider} /> : null}
              <View style={[styles.stat, i === 0 && styles.statFirst]}>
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
  wrap: { marginHorizontal: 16, paddingVertical: 4, gap: 4 },
  leadLabel: { fontSize: 13, color: Colors.foregroundMuted },
  leadValue: {
    fontSize: 30,
    fontWeight: "600",
    color: Colors.foreground,
    letterSpacing: -0.5,
    fontVariant: ["tabular-nums"],
  },
  leadMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  leadNote: { flexShrink: 1, fontSize: 12, color: Colors.foregroundMuted },
  strip: {
    flexDirection: "row",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  stat: { flex: 1, paddingHorizontal: 12, gap: 2 },
  statFirst: { paddingLeft: 0 },
  divider: { width: 1, backgroundColor: Colors.borderLight },
  statLabel: { fontSize: 12, color: Colors.foregroundMuted },
  statValue: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  statNote: { fontSize: 11, color: Colors.foregroundMuted },
  change: { flexDirection: "row", alignItems: "center", gap: 2 },
  changeText: { fontWeight: "600" },
  bar: { borderRadius: 6, backgroundColor: Colors.borderLight },
  leadBar: { height: 32, width: "55%", marginVertical: 4 },
  statBar: { height: 18, width: "70%", marginTop: 2 },
});
