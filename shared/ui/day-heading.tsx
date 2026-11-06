import { View, Text, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";

/**
 * A dated list's group heading ("Yesterday") with what the group adds up
 * to on the right (redesign, 2026-11-06).
 */
export function DayHeading({ title, total }: { title: string; total?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.text} accessibilityRole="header">
        {title}
      </Text>
      {total ? <Text style={[styles.text, styles.total]}>{total}</Text> : null}
    </View>
  );
}

/** "Today", "Yesterday", "This week", "Last week", "This month", or the
 * month and year for anything older. */
export function dayGroupTitle(dateStr: string, now = new Date()): string {
  const date = new Date(dateStr);
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);
  const startOfThisWeek = new Date(startOfToday);
  startOfThisWeek.setDate(startOfThisWeek.getDate() - startOfThisWeek.getDay());
  const startOfLastWeek = new Date(startOfThisWeek);
  startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  if (date >= startOfToday) return "Today";
  if (date >= startOfYesterday) return "Yesterday";
  if (date >= startOfThisWeek) return "This week";
  if (date >= startOfLastWeek) return "Last week";
  if (date >= startOfThisMonth) return "This month";
  return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 18,
    paddingBottom: 2,
  },
  text: { fontSize: 13, fontWeight: "600", color: Colors.foregroundMuted },
  total: { fontVariant: ["tabular-nums"] },
});
