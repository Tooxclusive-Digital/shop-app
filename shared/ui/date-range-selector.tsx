import { View, Text, Pressable, Modal, StyleSheet } from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../constants/colors";

export type DatePreset = "7d" | "30d" | "90d" | "1y";
export type CompareMode = "wow" | "mom" | "yoy" | "custom";

type DateRangeSelectorProps = {
  preset: DatePreset;
  compareMode: CompareMode;
  onPresetChange: (p: DatePreset) => void;
  onCompareModeChange: (m: CompareMode) => void;
};

const PRESETS: { label: string; value: DatePreset }[] = [
  { label: "Last 7 days", value: "7d" },
  { label: "Last 30 days", value: "30d" },
  { label: "Last 90 days", value: "90d" },
  { label: "Last 12 months", value: "1y" },
];

const COMPARE_MODES: { label: string; value: CompareMode }[] = [
  { label: "vs Last month", value: "mom" },
  { label: "vs Last week", value: "wow" },
  { label: "vs Last year", value: "yoy" },
];

function presetLabel(p: DatePreset) {
  return PRESETS.find((x) => x.value === p)?.label ?? p;
}

function compareModeLabel(m: CompareMode) {
  return COMPARE_MODES.find((x) => x.value === m)?.label ?? m;
}

export function DateRangeSelector({
  preset,
  compareMode,
  onPresetChange,
  onCompareModeChange,
}: DateRangeSelectorProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
      >
        <Ionicons name="calendar-outline" size={14} color={Colors.primary} />
        <Text style={styles.triggerText}>{presetLabel(preset)}</Text>
        <Text style={styles.compareText}>{compareModeLabel(compareMode)}</Text>
        <Ionicons name="chevron-down" size={12} color={Colors.placeholder} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />

        <View style={styles.sheet}>
          <View style={styles.handle} />

          {/* Date range */}
          <Text style={styles.sectionLabel}>Date Range</Text>
          <View style={styles.optionGroup}>
            {PRESETS.map((p) => (
              <Pressable
                key={p.value}
                style={[
                  styles.option,
                  preset === p.value && styles.optionActive,
                ]}
                onPress={() => {
                  onPresetChange(p.value);
                  setOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.optionText,
                    preset === p.value && styles.optionTextActive,
                  ]}
                >
                  {p.label}
                </Text>
                {preset === p.value && (
                  <Ionicons name="checkmark" size={16} color={Colors.primary} />
                )}
              </Pressable>
            ))}
          </View>

          {/* Compare mode */}
          <Text style={[styles.sectionLabel, { marginTop: 16 }]}>
            Compare Period
          </Text>
          <View style={styles.optionGroup}>
            {COMPARE_MODES.map((m) => (
              <Pressable
                key={m.value}
                style={[
                  styles.option,
                  compareMode === m.value && styles.optionActive,
                ]}
                onPress={() => {
                  onCompareModeChange(m.value);
                  setOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.optionText,
                    compareMode === m.value && styles.optionTextActive,
                  ]}
                >
                  {m.label}
                </Text>
                {compareMode === m.value && (
                  <Ionicons name="checkmark" size={16} color={Colors.primary} />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </>
  );
}

export function presetToRange(preset: DatePreset): {
  from: string;
  to: string;
} {
  const to = new Date();
  const from = new Date();

  if (preset === "7d") from.setDate(from.getDate() - 7);
  else if (preset === "30d") from.setDate(from.getDate() - 30);
  else if (preset === "90d") from.setDate(from.getDate() - 90);
  else if (preset === "1y") from.setFullYear(from.getFullYear() - 1);

  return { from: from.toISOString(), to: to.toISOString() };
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pressed: { opacity: 0.75 },
  triggerText: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foreground,
  },
  compareText: {
    fontSize: 11,
    color: Colors.placeholder,
    borderLeftWidth: 1,
    borderLeftColor: Colors.border,
    paddingLeft: 6,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  optionGroup: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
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
    fontWeight: "700",
  },
});
