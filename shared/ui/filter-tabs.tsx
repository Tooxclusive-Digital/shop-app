import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";

export type FilterTab<T extends string> = {
  label: string;
  value: T;
  count?: number;
};

/**
 * A list's filters as underlined text tabs with their counts in brackets
 * beside the label ("Unpaid (2)"), scrolling sideways when they don't
 * fit. The flat alternative to SegmentedTabs' blue pills (redesign,
 * 2026-11-06).
 */
export function FilterTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: FilterTab<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
        bounces={false}
      >
        {tabs.map((tab) => {
          const active = tab.value === value;
          return (
            <Pressable
              key={tab.value}
              onPress={() => onChange(tab.value)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[styles.tab, active && styles.tabActive]}
            >
              <Text style={[styles.label, active && styles.labelActive]}>
                {tab.label}
                {tab.count ? (
                  <Text style={styles.count}>{` (${tab.count})`}</Text>
                ) : null}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  content: { flexDirection: "row", gap: 20, paddingHorizontal: 16 },
  tab: {
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
    marginBottom: -1,
  },
  tabActive: { borderBottomColor: Colors.primary },
  label: { fontSize: 14, fontWeight: "600", color: Colors.foregroundMuted },
  labelActive: { color: Colors.foreground },
  count: {
    fontWeight: "500",
    color: Colors.foregroundMuted,
    fontVariant: ["tabular-nums"],
  },
});
