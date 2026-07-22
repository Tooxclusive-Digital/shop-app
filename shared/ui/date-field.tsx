import { useState } from "react";
import { Pressable, Text, View, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "./sheet-modal";
import { CalendarGrid } from "@/shared/ui/calendar-grid";

function formatDate(date: Date) {
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function DateField({
  value,
  onChange,
  placeholder = "Select date",
  minimumDate,
  maximumDate,
}: {
  value: string; // "YYYY-MM-DD" or ""
  onChange: (value: string) => void;
  placeholder?: string;
  minimumDate?: Date;
  maximumDate?: Date;
}) {
  const [open, setOpen] = useState(false);

  const dateValue = value ? new Date(`${value}T00:00:00`) : new Date();

  const handleSelect = (date: Date) => {
    const iso = date.toISOString().slice(0, 10);
    onChange(iso);
    setOpen(false);
  };

  return (
    <>
      <Pressable style={styles.field} onPress={() => setOpen(true)}>
        <Text style={value ? styles.valueText : styles.placeholderText}>
          {value ? formatDate(dateValue) : placeholder}
        </Text>
        <Feather name="calendar" size={16} color={Colors.placeholder} />
      </Pressable>

      <SheetModal visible={open} onClose={() => setOpen(false)}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Select date</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={8}>
              <Feather name="x" size={22} color={Colors.placeholder} />
            </Pressable>
          </View>

          <CalendarGrid
            value={dateValue}
            onSelect={handleSelect}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
          />
          <View style={{ height: 16 }} />
      </SheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    backgroundColor: Colors.muted,
  },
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
  sheetTitle: { fontSize: 15, fontWeight: "700", color: Colors.foreground },
});
