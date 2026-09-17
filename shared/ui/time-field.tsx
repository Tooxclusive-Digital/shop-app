import { useMemo, useRef, useState } from "react";
import {
  Pressable,
  Text,
  View,
  FlatList,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "./sheet-modal";

/**
 * Picks a time as "HH:mm", the only format the booking endpoints accept.
 *
 * A plain TextInput can't do this on a phone: `keyboardType="numeric"`
 * has no colon key on iOS, so a merchant literally cannot type "09:30"
 * and the backend rejects whatever they manage instead. Admin gets this
 * free from `<input type="time">`; React Native has no equivalent, so
 * the value is chosen from a list and never typed.
 *
 * Fixed 15-minute steps rather than a free wheel — opening hours land on
 * quarter-hours in practice, and a short list is faster to scan than
 * 1,440 rows.
 */
const STEP_MINUTES = 15;

function buildTimes() {
  const times: string[] = [];
  for (let m = 0; m < 24 * 60; m += STEP_MINUTES) {
    const h = Math.floor(m / 60);
    const min = m % 60;
    times.push(
      `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`,
    );
  }
  return times;
}

const TIMES = buildTimes();
const ROW_HEIGHT = 48;

/** 24-hour "HH:mm" shown in the viewer's own convention, so a merchant
 * who thinks in am/pm isn't forced to translate. */
function formatTime(value: string) {
  const [h, m] = value.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return value;
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function TimeField({
  value,
  onChange,
  placeholder = "Select time",
  disabled = false,
  accessibilityLabel,
}: {
  /** "HH:mm", or "" when unset. */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const listRef = useRef<FlatList<string>>(null);

  // Where to open the list. An unset field starts at 09:00 rather than
  // midnight, which is the far end of a 96-row list from any working hour.
  const initialIndex = useMemo(() => {
    const target = value || "09:00";
    const exact = TIMES.indexOf(target);
    if (exact >= 0) return exact;
    // A stored time off the 15-minute grid (set before this field existed,
    // or by admin) still opens near itself rather than at the top.
    const [h, m] = target.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return 36;
    return Math.min(
      TIMES.length - 1,
      Math.round((h * 60 + m) / STEP_MINUTES),
    );
  }, [value]);

  const handleSelect = (time: string) => {
    onChange(time);
    setOpen(false);
  };

  return (
    <>
      <Pressable
        style={[styles.field, disabled && styles.fieldDisabled]}
        onPress={() => !disabled && setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        <Text style={value ? styles.valueText : styles.placeholderText}>
          {value ? formatTime(value) : placeholder}
        </Text>
        <Feather name="clock" size={15} color={Colors.placeholder} />
      </Pressable>

      <SheetModal
        visible={open}
        onClose={() => setOpen(false)}
        padded={false}
        sheetStyle={{ maxHeight: "70%" }}
      >
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>{placeholder}</Text>
          <Pressable onPress={() => setOpen(false)} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <FlatList
          ref={listRef}
          data={TIMES}
          keyExtractor={(t) => t}
          initialScrollIndex={initialIndex}
          getItemLayout={(_, index) => ({
            length: ROW_HEIGHT,
            offset: ROW_HEIGHT * index,
            index,
          })}
          renderItem={({ item }) => {
            const selected = item === value;
            return (
              <Pressable
                style={[styles.row, selected && styles.rowSelected]}
                onPress={() => handleSelect(item)}
              >
                <Text
                  style={[styles.rowText, selected && styles.rowTextSelected]}
                >
                  {formatTime(item)}
                </Text>
                {selected && (
                  <Feather name="check" size={18} color={Colors.primary} />
                )}
              </Pressable>
            );
          }}
        />
      </SheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 40,
    backgroundColor: Colors.muted,
  },
  fieldDisabled: { opacity: 0.5 },
  valueText: { fontSize: 14, color: Colors.foreground },
  placeholderText: { fontSize: 14, color: Colors.placeholder },

  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  sheetTitle: { fontSize: 15, fontWeight: "600", color: Colors.foreground },

  row: {
    height: ROW_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  rowSelected: { backgroundColor: Colors.primaryLight },
  rowText: { fontSize: 15, color: Colors.foreground },
  rowTextSelected: { fontWeight: "600", color: Colors.primary },
});
