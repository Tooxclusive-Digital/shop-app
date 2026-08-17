import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";

export type FilterGroup<T extends string = string> = {
  /** Section heading, e.g. "Status" or "Sort by". */
  label: string;
  value: T;
  options: { label: string; value: T }[];
  onChange: (value: T) => void;
};

/**
 * Several option groups in one sheet, so a screen can collapse a whole row of
 * DropdownButtons into a single "Filter" trigger.
 *
 * Shares DropdownButton's option styling deliberately — this is the same
 * interaction, just batched, and the two shouldn't drift apart visually.
 *
 * Closes on selection, like DropdownButton: setting two options is rare, and
 * making every pick require a manual dismiss is the more common annoyance.
 */
export function FilterSheet({
  visible,
  onClose,
  groups,
}: {
  visible: boolean;
  onClose: () => void;
  groups: FilterGroup<any>[];
}) {
  return (
    <SheetModal visible={visible} onClose={onClose}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {groups.map((group, index) => (
          <View
            key={group.label}
            style={index > 0 ? styles.groupSpaced : undefined}
          >
            <Text style={styles.sectionLabel}>{group.label}</Text>
            <View style={styles.optionGroup}>
              {group.options.map((opt) => {
                const active = group.value === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    style={[styles.option, active && styles.optionActive]}
                    onPress={() => {
                      group.onChange(opt.value);
                      onClose();
                    }}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        active && styles.optionTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                    {active && (
                      <Feather name="check" size={16} color={Colors.primary} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  groupSpaced: { marginTop: 20 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  optionGroup: { gap: 2 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 12,
  },
  optionActive: { backgroundColor: Colors.primaryLight },
  optionText: {
    fontSize: 14,
    color: Colors.foregroundMuted,
    fontWeight: "500",
  },
  optionTextActive: { color: Colors.primary, fontWeight: "600" },
});
