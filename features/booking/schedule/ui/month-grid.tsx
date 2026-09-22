import { memo, useMemo } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  isBefore,
  startOfDay,
  getDay,
  format,
} from "date-fns";
import { Colors } from "@/shared/constants/colors";
import { chipColorFor } from "@/features/booking/appointments/config/status-colors";
import { firstName } from "../utils/event-display";
import type { ScheduleEvent } from "../types/schedule-event.type";
import type {
  WeeklyHoursSlot,
  DateOverride,
} from "@/features/booking/resources/types/resource.type";

const WEEKDAY_LABELS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
// Two chips: a day with two bookings is common enough that hiding the
// second behind "+1 more" wasted the counter on something the cell has
// room to show. A chip is two lines tall (time above, first name below),
// so two of them plus the "+N more" line is what DAY_CELL_HEIGHT is
// sized for — raising this again means raising that too, or the last
// line clips.
const MAX_CHIPS_PER_DAY = 2;

// Cells sit flush against each other (shared grid lines via each cell's
// own border, not a gap) so the month reads as one connected grid rather
// than a set of separate rounded boxes.
export function monthCellSize(containerWidth: number) {
  const cellSize = (containerWidth - 24) / 7;
  return { cellSize, rowWidth: cellSize * 7 };
}

// Mirrors the actual layout below (optional weekdayRow + N week rows,
// each dayCell's fixed minHeight + gaps) so FlatList's
// getItemLayout can report exact offsets upfront — without this,
// initialScrollIndex silently fails to land on the right item because
// FlatList has nothing to estimate variable-height items from before
// they've been measured.
const WEEKDAY_ROW_HEIGHT = 11 + 8 * 2 + 12; // fontSize + paddingVertical (top+bottom) + marginBottom
const DAY_CELL_HEIGHT = 68; // matches styles.dayCell.minHeight, the floor
// used when a cellHeight isn't passed. The paged calendar always passes
// one — (viewport - chrome) / weekCount, so a month fills its page — and
// that works out well above this on any phone, which is the room the two
// chips plus "+N more" actually live in. This constant only has to keep
// getItemLayout's estimate consistent with the unpaged fallback.
const GRID_TOP_PADDING = 8; // styles.gridRows has no vertical padding of
// its own; the row-to-row gap below already accounts for CELL_GAP.

export function monthGridHeight(month: Date, showWeekdayLabels: boolean) {
  const monthStart = startOfMonth(month);
  const monthEnd = endOfMonth(month);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDay = getDay(monthStart);
  const weekCount = Math.ceil((daysInMonth.length + startDay) / 7);

  return (
    (showWeekdayLabels ? WEEKDAY_ROW_HEIGHT : 0) +
    GRID_TOP_PADDING +
    weekCount * DAY_CELL_HEIGHT
  );
}

/** Weeks a month spans: 4 through 6. Used to divide the available height
 * so a month fills its page exactly. */
export function monthWeekCount(month: Date) {
  const monthStart = startOfMonth(month);
  const daysInMonth = eachDayOfInterval({
    start: monthStart,
    end: endOfMonth(month),
  });
  return Math.ceil((daysInMonth.length + getDay(monthStart)) / 7);
}

type Props = {
  month: Date;
  cellSize: number;
  rowWidth: number;
  /** Overrides the fixed 68px row height so a month can be sized to fill
   * the viewport. Rows stretch or compress to fit the weeks this
   * particular month spans. */
  cellHeight?: number;
  /** Reports the measured height of the label + weekday header, so a
   * caller sizing months to the viewport can subtract the real value
   * instead of duplicating these styles as constants. */
  onChromeLayout?: (height: number) => void;
  showWeekdayLabels?: boolean;
  events: ScheduleEvent[];
  weeklyHours: WeeklyHoursSlot[];
  overrides: DateOverride[];
  onDayPress: (date: Date) => void;
  onEventPress: (appointmentId: string) => void;
};

export const MonthGrid = memo(function MonthGrid({
  month,
  cellSize,
  rowWidth,
  cellHeight,
  onChromeLayout,
  showWeekdayLabels,
  events,
  weeklyHours,
  overrides,
  onDayPress,
  onEventPress,
}: Props) {
  const weeks = useMemo(() => {
    const monthStart = startOfMonth(month);
    const monthEnd = endOfMonth(month);
    const daysInMonth = eachDayOfInterval({
      start: monthStart,
      end: monthEnd,
    });

    const startDay = getDay(monthStart);
    const totalCells = Math.ceil((daysInMonth.length + startDay) / 7) * 7;
    const cells = Array.from({ length: totalCells }, (_, index) => {
      const date = new Date(monthStart);
      date.setDate(date.getDate() + (index - startDay));
      return date;
    });
    const result: Date[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      result.push(cells.slice(i, i + 7));
    }
    return result;
  }, [month]);

  // Grouping events by date once per render (instead of filtering the
  // full events array inside the day loop, ~35-42 times per month) is
  // what actually mattered for the VirtualizedList "slow to update"
  // warning — with 27 mounted months this was O(days × events) on every
  // scroll-driven re-render.
  const eventsByDate = useMemo(() => {
    const map = new Map<string, typeof events>();
    for (const e of events) {
      const key = format(new Date(e.startAt), "yyyy-MM-dd");
      const existing = map.get(key);
      if (existing) existing.push(e);
      else map.set(key, [e]);
    }
    return map;
  }, [events]);

  const overridesByDate = useMemo(() => {
    const map = new Map<string, DateOverride>();
    for (const o of overrides) map.set(o.date, o);
    return map;
  }, [overrides]);

  const slotsByWeekday = useMemo(() => {
    const map = new Map<number, WeeklyHoursSlot[]>();
    for (const s of weeklyHours) {
      if (!s.isActive) continue;
      const existing = map.get(s.dayOfWeek);
      if (existing) existing.push(s);
      else map.set(s.dayOfWeek, [s]);
    }
    return map;
  }, [weeklyHours]);

  return (
    <View>
      {/* No month label here — the toolbar above the list already names
          the visible month, and repeating it inside each page put the
          same words twice on screen. */}
      <View
        onLayout={(e) => onChromeLayout?.(e.nativeEvent.layout.height)}
      >
        {showWeekdayLabels && (
          <View style={[styles.weekdayRow, { width: rowWidth }]}>
            {WEEKDAY_LABELS.map((d, i) => (
              <Text key={i} style={[styles.weekdayLabel, { width: cellSize }]}>
                {d}
              </Text>
            ))}
          </View>
        )}
      </View>

      <View style={[styles.gridRows, { width: rowWidth }]}>
        {weeks.map((week, weekIndex) => (
          <View key={weekIndex} style={[styles.weekRow, { width: rowWidth }]}>
            {week.map((date, dayIndex) => {
              const isCurrentMonth = isSameMonth(date, month);
              const isTodayDay = isToday(date);
              const isPastDay = isBefore(date, startOfDay(new Date()));
              const dateStr = format(date, "yyyy-MM-dd");
              const dayEvents = eventsByDate.get(dateStr) ?? [];

              const override = overridesByDate.get(dateStr);
              const hasDefaultSlots =
                (slotsByWeekday.get(getDay(date))?.length ?? 0) > 0;
              const isClosed = override
                ? override.isClosed
                : !hasDefaultSlots;

              const isLastColumn = dayIndex === week.length - 1;
              const isLastRow = weekIndex === weeks.length - 1;

              return (
                <Pressable
                  key={dayIndex}
                  onPress={() => onDayPress(date)}
                  style={[
                    styles.dayCell,
                    { width: cellSize },
                    // minHeight has to be cleared, not just overridden:
                    // it beats `height` whenever it is the larger value,
                    // which is exactly the case that made a tall month
                    // overflow its page and show the next one beneath.
                    cellHeight
                      ? { height: cellHeight, minHeight: 0 }
                      : null,
                    isLastColumn && styles.dayCellNoRightBorder,
                    isLastRow && styles.dayCellNoBottomBorder,
                    !isCurrentMonth && styles.dayCellDim,
                    isClosed && styles.dayCellClosed,
                  ]}
                >
                  <View style={styles.dayCellHeader}>
                    <View
                      style={[
                        styles.dayNumberWrap,
                        isTodayDay && styles.dayNumberWrapToday,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayNumber,
                          isPastDay && !isTodayDay && styles.dayNumberPast,
                          isTodayDay && styles.dayNumberToday,
                        ]}
                      >
                        {format(date, "d")}
                      </Text>
                    </View>
                    {isClosed && (
                      <Feather
                        name="moon"
                        size={9}
                        color={Colors.foregroundMuted}
                      />
                    )}
                  </View>

                  <View style={styles.chipStack}>
                    {dayEvents.slice(0, MAX_CHIPS_PER_DAY).map((e) => {
                      const chip = chipColorFor(e.status);
                      return (
                        <Pressable
                          key={e.id}
                          onPress={() =>
                            e.appointmentId && onEventPress(e.appointmentId)
                          }
                          style={[styles.chip, { backgroundColor: chip.bg }]}
                        >
                          {/* Two lines rather than one: a cell is about a
                              seventh of the screen, so "14:30 Alexandra"
                              on one line truncated before the name was
                              readable. Time above, first name below,
                              both complete. */}
                          <Text
                            style={[styles.chipTime, { color: chip.text }]}
                            numberOfLines={1}
                          >
                            {format(new Date(e.startAt), "HH:mm")}
                          </Text>
                          <Text
                            style={[styles.chipText, { color: chip.text }]}
                            numberOfLines={1}
                          >
                            {firstName(e.title)}
                          </Text>
                        </Pressable>
                      );
                    })}
                    {dayEvents.length > MAX_CHIPS_PER_DAY && (
                      <Text style={styles.moreText}>
                        +{dayEvents.length - MAX_CHIPS_PER_DAY} more
                      </Text>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  weekdayRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignSelf: "center",
    paddingVertical: 8,
    marginBottom: 12,
  },
  weekdayLabel: {
    textAlign: "center",
    fontSize: 11,
    fontWeight: "700",
    color: Colors.primary,
    letterSpacing: 0.3,
  },
  gridRows: {
    alignSelf: "center",
    marginHorizontal: 12,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: Colors.border,
  },
  weekRow: {
    flexDirection: "row",
  },
  // Flush against each other — each cell's own right/bottom border forms
  // shared grid lines with its neighbors, plus the container's top/left
  // border above, so the month reads as one connected grid instead of
  // separate rounded boxes.
  dayCell: {
    minHeight: 68,
    paddingVertical: 4,
    paddingHorizontal: 3,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  dayCellNoRightBorder: { borderRightWidth: 0 },
  dayCellNoBottomBorder: { borderBottomWidth: 0 },
  dayCellDim: { opacity: 0.4 },
  dayCellClosed: { backgroundColor: Colors.muted },
  dayCellHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 2,
  },
  dayNumberWrap: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  dayNumberWrapToday: { backgroundColor: Colors.primary },
  dayNumber: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  dayNumberPast: { color: Colors.placeholder },
  dayNumberToday: { color: "#fff" },
  chipStack: { marginTop: 3, gap: 3 },
  chip: {
    borderRadius: 5,
    paddingHorizontal: 3,
    paddingVertical: 3,
  },
  chipTime: { fontSize: 10, fontWeight: "600", opacity: 0.75 },
  chipText: { fontSize: 10.5, fontWeight: "600" },
  // Sits below two stacked chips rather than one now, so it is ruled off
  // from them: without the line the count reads as a third chip's text
  // rather than a summary of what is hidden. The rule is inset to the
  // chips' own edges so it reads as belonging to the stack, not as
  // another grid line cutting the cell in half.
  moreText: {
    fontSize: 9,
    color: Colors.foregroundMuted,
    paddingLeft: 2,
    marginTop: 3,
    paddingTop: 3,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
});
