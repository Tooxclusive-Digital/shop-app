import { View, Text, Pressable, StyleSheet } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "../constants/colors";
import { SheetModal } from "./sheet-modal";

/** "mtd": month to date, from the 1st of this month to now, as the
 * web's "This month". */
export type DatePreset = "7d" | "30d" | "mtd" | "90d" | "1y";
export type CompareMode = "wow" | "mom" | "yoy" | "custom";

type DateRangeSelectorProps = {
  preset: DatePreset;
  compareMode?: CompareMode;
  onPresetChange: (p: DatePreset) => void;
  onCompareModeChange?: (m: CompareMode) => void;
  /** Hides the compare-period picker — for screens whose data hook has no
   * compare-mode support, so the trigger doesn't advertise a control that
   * silently does nothing. */
  hideCompareMode?: boolean;
};

const PRESETS: { label: string; value: DatePreset }[] = [
  { label: "Last 7 days", value: "7d" },
  { label: "Last 30 days", value: "30d" },
  { label: "Month to date", value: "mtd" },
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
  hideCompareMode = false,
}: DateRangeSelectorProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
      >
        <Feather name="calendar" size={16} color={Colors.primary} />
        <Text style={styles.triggerText}>{presetLabel(preset)}</Text>
        {!hideCompareMode && compareMode ? (
          <Text style={styles.compareText}>
            {compareModeLabel(compareMode)}
          </Text>
        ) : null}
        <Feather name="chevron-down" size={14} color={Colors.placeholder} />
      </Pressable>

      <SheetModal visible={open} onClose={() => setOpen(false)}>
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
                  <Feather name="check" size={16} color={Colors.primary} />
                )}
              </Pressable>
            ))}
          </View>

          {/* Compare mode */}
          {!hideCompareMode && onCompareModeChange ? (
            <>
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
                      <Feather name="check" size={16} color={Colors.primary} />
                    )}
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}
      </SheetModal>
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
  else if (preset === "mtd") {
    from.setDate(1);
    from.setHours(0, 0, 0, 0);
  }
  else if (preset === "90d") from.setDate(from.getDate() - 90);
  else if (preset === "1y") from.setFullYear(from.getFullYear() - 1);

  return { from: from.toISOString(), to: to.toISOString() };
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: Colors.muted,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pressed: { opacity: 0.6 },
  triggerText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    letterSpacing: -0.1,
  },
  compareText: {
    fontSize: 11,
    color: Colors.foregroundMuted,
    fontWeight: "500",
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.placeholder,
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
