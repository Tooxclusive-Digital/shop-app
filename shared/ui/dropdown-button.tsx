import { View, Text, Pressable, StyleSheet } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "../constants/colors";
import { SheetModal } from "./sheet-modal";

export type DropdownOption<T extends string> = { label: string; value: T };

type DropdownButtonProps<T extends string> = {
  label: string;
  value: T;
  options: DropdownOption<T>[];
  onChange: (v: T) => void;
  icon?: string;
};

// Small trigger + bottom-sheet picker, matching DateRangeSelector's
// pattern — used for Filters/Sort style controls anywhere a list screen
// needs a compact dropdown instead of filter chips eating horizontal space.
export function DropdownButton<T extends string>({
  label,
  value,
  options,
  onChange,
  icon = "chevron-down",
}: DropdownButtonProps<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
      >
        <Text style={styles.triggerText} numberOfLines={1}>
          {selected ? selected.label : label}
        </Text>
        <Feather name={icon as any} size={14} color={Colors.foregroundMuted} />
      </Pressable>

      <SheetModal visible={open} onClose={() => setOpen(false)}>
        <Text style={styles.sectionLabel}>{label}</Text>

          <View style={styles.optionGroup}>
            {options.map((opt) => (
              <Pressable
                key={opt.value}
                style={[styles.option, value === opt.value && styles.optionActive]}
                onPress={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.optionText,
                    value === opt.value && styles.optionTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
                {value === opt.value && (
                  <Feather name="check" size={16} color={Colors.primary} />
                )}
              </Pressable>
            ))}
          </View>
      </SheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  pressed: { opacity: 0.6 },
  triggerText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  optionGroup: {
    gap: 2,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 12,
  },
  optionActive: {
    backgroundColor: Colors.primaryLight,
  },
  optionText: {
    fontSize: 14,
    color: Colors.foregroundMuted,
    fontWeight: "500",
  },
  optionTextActive: {
    color: Colors.primary,
    fontWeight: "600",
  },
});
