import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";

export type FilterChip<T extends string> = {
  label: string;
  value: T;
  count?: number;
};

type FilterChipsProps<T extends string> = {
  chips: FilterChip<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function FilterChips<T extends string>({
  chips,
  value,
  onChange,
}: FilterChipsProps<T>) {
  return (
    <ScrollView
      horizontal
      showsVerticalScrollIndicator={false}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      bounces={false}
    >
      {chips.map((chip) => {
        const isActive = value === chip.value;
        const showCount =
          typeof chip.count === "number" && (chip.count > 0 || isActive);

        return (
          <Pressable
            key={chip.value}
            onPress={() => onChange(chip.value)}
            style={[styles.chip, isActive && styles.chipActive]}
          >
            <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
              {chip.label}
            </Text>
            {showCount && (
              <View
                style={[styles.countBadge, isActive && styles.countBadgeActive]}
              >
                <Text
                  style={[styles.countText, isActive && styles.countTextActive]}
                >
                  {chip.count}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 16,
    gap: 6,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.placeholder,
  },
  chipTextActive: {
    color: "#fff",
  },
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
  countText: {
    fontSize: 9,
    fontWeight: "700",
    color: Colors.placeholder,
  },
  countTextActive: {
    color: "#fff",
  },
});
