import { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function startOfDay(d: Date) {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function buildMonthGrid(year: number, month: number): (Date | null)[] {
  const firstOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingBlanks = firstOfMonth.getDay();

  const cells: (Date | null)[] = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(new Date(year, month, day));
  }
  while (cells.length % 7 !== 0) cells.push(null);

  return cells;
}

export function CalendarGrid({
  value,
  onSelect,
  minimumDate,
  maximumDate,
}: {
  value: Date;
  onSelect: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
}) {
  const [cursor, setCursor] = useState(
    () => new Date(value.getFullYear(), value.getMonth(), 1),
  );

  const today = startOfDay(new Date());
  const min = minimumDate ? startOfDay(minimumDate) : null;
  const max = maximumDate ? startOfDay(maximumDate) : null;

  const cells = buildMonthGrid(cursor.getFullYear(), cursor.getMonth());

  const goPrevMonth = () =>
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() - 1, 1));
  const goNextMonth = () =>
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + 1, 1));

  const monthLabel = cursor.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={goPrevMonth} hitSlop={8} style={styles.navBtn}>
          <Feather name="chevron-left" size={20} color={Colors.foreground} />
        </Pressable>
        <Text style={styles.monthLabel}>{monthLabel}</Text>
        <Pressable onPress={goNextMonth} hitSlop={8} style={styles.navBtn}>
          <Feather name="chevron-right" size={20} color={Colors.foreground} />
        </Pressable>
      </View>

      <View style={styles.weekdayRow}>
        {WEEKDAY_LABELS.map((label, i) => (
          <View key={i} style={styles.cell}>
            <Text style={styles.weekdayText}>{label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((date, i) => {
          if (!date) return <View key={i} style={styles.cell} />;

          const disabled =
            (min && date < min) || (max && date > max) || false;
          const isSelected = isSameDay(date, value);
          const isToday = isSameDay(date, today);

          return (
            <View key={i} style={styles.cell}>
              <Pressable
                disabled={disabled}
                onPress={() => onSelect(date)}
                style={[
                  styles.dayBtn,
                  isSelected && styles.dayBtnSelected,
                  isToday && !isSelected && styles.dayBtnToday,
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    disabled && styles.dayTextDisabled,
                    isSelected && styles.dayTextSelected,
                    isToday && !isSelected && styles.dayTextToday,
                  ]}
                >
                  {date.getDate()}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const CELL_SIZE = 40;

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  navBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.muted,
  },
  monthLabel: { fontSize: 15, fontWeight: "700", color: Colors.foreground },

  weekdayRow: { flexDirection: "row" },
  grid: { flexDirection: "row", flexWrap: "wrap" },

  cell: {
    width: `${100 / 7}%`,
    height: CELL_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  weekdayText: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
  },

  dayBtn: {
    width: CELL_SIZE - 6,
    height: CELL_SIZE - 6,
    borderRadius: (CELL_SIZE - 6) / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  dayBtnSelected: { backgroundColor: Colors.primary },
  dayBtnToday: { borderWidth: 1, borderColor: Colors.primary },

  dayText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  dayTextDisabled: { color: Colors.subtle },
  dayTextSelected: { color: "#fff", fontWeight: "700" },
  dayTextToday: { color: Colors.primary },
});
