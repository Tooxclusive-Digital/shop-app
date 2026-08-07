import { View, StyleSheet, type ViewStyle } from "react-native";
import { Colors } from "@/shared/constants/colors";

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
  /** Suppresses the trailing hairline on the final row. */
  last?: boolean;
};

/**
 * A single row in an iOS-style grouped list (Products, Customers, Quotes,
 * Bundles, Reviews, Notifications…).
 *
 * Rows are edge-to-edge on one continuous surface, separated by hairlines —
 * not floating cards with gaps between them. Every consumer renders this the
 * same way, so the shape lives here rather than in 20+ call sites.
 *
 * `last` drops the trailing hairline; most lists don't bother passing it,
 * since a final separator above the list's bottom padding is unobtrusive.
 */
export function RowCard({ children, style, last = false }: Props) {
  return (
    <View style={[styles.row, last && styles.rowLast, style]}>{children}</View>
  );
}

/**
 * An explicit grouped container, for lists that build their own rows rather
 * than mapping RowCard (More, Orders' date sections). Rounds and borders the
 * whole group.
 *
 * Deliberately unopinionated about separators: Orders draws its own via
 * OrderRow's showDivider, while More uses RowCardSeparator. Both get their
 * radius/border/background from here so the two patterns can't drift apart.
 */
export function RowCardGroup({ children, style }: Props) {
  return (
    <View style={[styles.card, styles.group, styles.groupFullBleed, style]}>
      {children}
    </View>
  );
}

/** Hairline between rows inside a RowCardGroup, inset to clear a leading icon. */
export function RowCardSeparator({ inset = 0 }: { inset?: number }) {
  return <View style={[styles.separator, { marginLeft: inset }]} />;
}

const styles = StyleSheet.create({
  row: {
    // Full-bleed: with a white page there's no surface behind the row for an
    // inset to reveal, so rows supply their own horizontal padding instead.
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    overflow: "hidden",
  },
  rowLast: { borderBottomWidth: 0 },
  card: {
    marginBottom: 10,
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    overflow: "hidden",
  },
  // Full-bleed like the rows: a rounded border hugging both screen edges
  // reads as a mistake once there's no inset around it.
  groupFullBleed: {
    borderRadius: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
  },
  // The per-row bottom margin is what separates standalone cards; a group is
  // a single surface, so its outer spacing is the caller's business.
  group: { marginBottom: 0 },
  separator: {
    height: 1,
    backgroundColor: Colors.borderFaint,
  },
});
