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
  /** Tabs sized to their labels and scrolling sideways, for longer lists;
   * otherwise they share the row equally. */
  scrollable?: boolean;
  /** "segmented" for a choice inside a form (Add or Remove stock, a
   * format): a grey track with the chosen option in white. Tabs are for
   * switching what a screen shows. */
  variant?: "tabs" | "segmented";
};

/**
 * Tabs as underlined text with their counts in brackets, "Draft (2)"
 * (redesign, 2026-11-06), the same look as FilterTabs; was a row of blue
 * pills.
 * Kept under this name so the screens using it change in one place.
 * With variant="segmented" it's a form's choice control instead.
 */
export function SegmentedTabs<T extends string>({
  tabs,
  value,
  onChange,
  scrollable,
  variant = "tabs",
}: SegmentedTabsProps<T>) {
  if (variant === "segmented") {
    return (
      <View style={styles.track} accessibilityRole="radiogroup">
        {tabs.map((tab) => {
          const active = tab.value === value;
          return (
            <Pressable
              key={tab.value}
              style={[styles.segment, active && styles.segmentActive]}
              onPress={() => onChange(tab.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
            >
              <Text
                style={[styles.segmentText, active && styles.segmentTextActive]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  }

  const content = tabs.map((tab) => {
    const active = tab.value === value;
    return (
      <Pressable
        key={tab.value}
        style={[styles.tab, !scrollable && styles.tabEqual, active && styles.tabActive]}
        onPress={() => onChange(tab.value)}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
      >
        <Text
          style={[styles.label, active && styles.labelActive]}
          numberOfLines={1}
        >
          {tab.label}
          {tab.count ? (
            <Text style={styles.count}>{` (${tab.count})`}</Text>
          ) : null}
        </Text>
      </Pressable>
    );
  });

  if (scrollable) {
    return (
      <View style={styles.wrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          bounces={false}
        >
          {content}
        </ScrollView>
      </View>
    );
  }

  return <View style={[styles.wrap, styles.row]}>{content}</View>;
}

const styles = StyleSheet.create({
  wrap: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  row: { flexDirection: "row", gap: 16 },
  scrollContent: { flexDirection: "row", gap: 20 },
  tab: {
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
    marginBottom: -1,
    alignItems: "center",
  },
  tabEqual: { flex: 1 },
  tabActive: { borderBottomColor: Colors.primary },
  label: { fontSize: 14, fontWeight: "600", color: Colors.foregroundMuted },
  labelActive: { color: Colors.foreground },
  count: {
    fontWeight: "500",
    color: Colors.foregroundMuted,
    fontVariant: ["tabular-nums"],
  },
  track: {
    flexDirection: "row",
    padding: 3,
    gap: 3,
    borderRadius: 10,
    backgroundColor: Colors.borderLight,
  },
  segment: {
    flex: 1,
    height: 36,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  segmentActive: {
    backgroundColor: Colors.background,
    shadowColor: "#0b1220",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  segmentText: { fontSize: 14, fontWeight: "500", color: Colors.foregroundMuted },
  segmentTextActive: { fontWeight: "600", color: Colors.foreground },
});
