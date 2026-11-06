import { Fragment } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";

/**
 * Two to four figures side by side between hairlines (a product's price
 * and stock, say), each a small label over its value (redesign,
 * 2026-11-06).
 */
export function StatStrip({
  items,
}: {
  items: { label: string; value: string }[];
}) {
  return (
    <View style={styles.strip}>
      {items.map((item, i) => (
        <Fragment key={item.label}>
          {i > 0 ? <View style={styles.divider} /> : null}
          <View style={[styles.cell, i === 0 && styles.first]}>
            <Text style={styles.label} numberOfLines={1}>
              {item.label}
            </Text>
            <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
              {item.value}
            </Text>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: "row",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.borderLight,
  },
  cell: { flex: 1, paddingHorizontal: 14, gap: 2 },
  first: { paddingLeft: 0 },
  divider: { width: 1, backgroundColor: Colors.borderLight },
  label: { fontSize: 12, color: Colors.foregroundMuted },
  value: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
});
