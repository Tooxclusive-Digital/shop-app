import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";

export type SegmentedTab<T extends string> = {
  label: string;
  value: T;
  count?: number;
};

type SegmentedTabsProps<T extends string> = {
  tabs: SegmentedTab<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Equal-width segments filling the row (pricing screen style) vs. a
   * horizontally-scrollable row of variable-width pills — use scrollable
   * when there are more than a handful of tabs, or labels vary a lot in
   * length. */
  scrollable?: boolean;
};

// Pill-tab switcher ported from the pricing screen's plan-tier tabs,
// extended with optional count badges and a scrollable mode so it also
// covers longer tab lists (e.g. order status filters).
export function SegmentedTabs<T extends string>({
  tabs,
  value,
  onChange,
  scrollable,
}: SegmentedTabsProps<T>) {
  const content = tabs.map((tab) => {
    const active = tab.value === value;
    const showCount = typeof tab.count === "number" && (tab.count > 0 || active);

    return (
      <Pressable
        key={tab.value}
        style={[
          styles.tab,
          scrollable && styles.tabScrollable,
          active && styles.tabActive,
        ]}
        onPress={() => onChange(tab.value)}
      >
        <Text style={[styles.tabText, active && styles.tabTextActive]}>
          {tab.label}
        </Text>
        {showCount && (
          <View style={[styles.countBadge, active && styles.countBadgeActive]}>
            <Text style={[styles.countText, active && styles.countTextActive]}>
              {tab.count}
            </Text>
          </View>
        )}
      </Pressable>
    );
  });

  if (scrollable) {
    return (
      <View style={styles.tabs}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsScrollableContent}
          bounces={false}
        >
          {content}
        </ScrollView>
      </View>
    );
  }

  return <View style={styles.tabs}>{content}</View>;
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: "row",
    backgroundColor: Colors.muted,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  tabsScrollableContent: {
    flexDirection: "row",
    gap: 4,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 8,
    borderRadius: 9,
  },
  tabScrollable: {
    flex: 0,
    paddingHorizontal: 14,
  },
  tabActive: { backgroundColor: Colors.primary },
  tabText: { fontSize: 13, fontWeight: "600", color: Colors.foregroundMuted },
  tabTextActive: { color: "#fff" },
  countBadge: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  countBadgeActive: {
    backgroundColor: "rgba(255,255,255,0.25)",
  },
  countText: { fontSize: 9, fontWeight: "700", color: Colors.placeholder },
  countTextActive: { color: "#fff" },
});
