import { memo, useMemo } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import {
  startOfWeek,
  addDays,
  isToday,
  getDay,
  format,
} from "date-fns";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { Colors } from "@/shared/constants/colors";
import { chipColorFor } from "@/features/booking/appointments/config/status-colors";
import { useServices } from "@/features/booking/services/hooks/use-services";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { firstName } from "../utils/event-display";
import type { ScheduleEvent } from "../types/schedule-event.type";
import type {
  WeeklyHoursSlot,
  DateOverride,
} from "@/features/booking/resources/types/resource.type";

const WEEKDAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"];
const TIME_GUTTER_WIDTH = 52;

/** Pixels per hour. Tall enough that a 30-minute booking still has room
 * for a name, which is the shortest slot most services use. */
const HOUR_HEIGHT = 64;

// The first hour label is lifted half its own height to centre on the
// line it names, which puts it above the top of the grid — without this
// padding it is clipped under the day header.
const GRID_TOP_PADDING = 10;
// Tall enough for name, time, service and price at their own line heights,
// plus the gaps between them and the block's padding — a 15-minute booking
// would otherwise be 16px and could show none of them.
const MIN_EVENT_HEIGHT = 79;

/** Hours drawn when a resource has no weekly hours at all — a full day
 * would be mostly empty rows scrolled past every time. */
const FALLBACK_START_HOUR = 8;
const FALLBACK_END_HOUR = 20;

function minutesSinceMidnight(date: Date) {
  return date.getHours() * 60 + date.getMinutes();
}

function hourLabel(hour: number) {
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  return format(date, "HH:mm");
}

/**
 * The hour range worth drawing.
 *
 * Derived from the resource's own weekly hours rather than fixed at
 * 00:00–24:00, so a salon working 9–6 doesn't scroll through eight empty
 * hours to reach its first appointment. Widened where an appointment
 * falls outside those hours — an overrun booking must stay visible, or
 * the grid would silently hide work that exists.
 */
function visibleHourRange(
  weeklyHours: WeeklyHoursSlot[],
  events: ScheduleEvent[],
) {
  let start = 24;
  let end = 0;

  for (const slot of weeklyHours) {
    if (!slot.isActive) continue;
    start = Math.min(start, Number(slot.startTime.slice(0, 2)));
    // Round the end hour up, so a 17:30 finish still draws the 17:00 row.
    const [h, m] = slot.endTime.split(":").map(Number);
    end = Math.max(end, m > 0 ? h + 1 : h);
  }

  for (const event of events) {
    const from = new Date(event.startAt);
    const to = new Date(event.endAt);
    start = Math.min(start, from.getHours());
    end = Math.max(end, to.getMinutes() > 0 ? to.getHours() + 1 : to.getHours());
  }

  if (start >= end) return { start: FALLBACK_START_HOUR, end: FALLBACK_END_HOUR };
  // One hour of breathing room at each end, clamped to the real day.
  return { start: Math.max(0, start - 1), end: Math.min(24, end + 1) };
}

type Props = {
  /** Any date inside the week to draw. */
  week: Date;
  width: number;
  events: ScheduleEvent[];
  weeklyHours: WeeklyHoursSlot[];
  overrides: DateOverride[];
  onDayPress: (date: Date) => void;
  onEventPress: (appointmentId: string) => void;
  /** Clearance for the floating tab dock and FAB, which overlay the
   * bottom of the screen — without it the last hours of the day sit
   * under them and can't be tapped. */
  bottomInset?: number;
};

/**
 * A week as seven day columns against an hour axis.
 *
 * The month grid answers "how busy is this month"; this answers "when am
 * I free on Thursday", which is the question a merchant taking bookings
 * actually asks. Blocks are positioned and sized by real start time and
 * duration, so a glance shows the shape of the day, not just its count.
 */
export const WeekGrid = memo(function WeekGrid({
  week,
  width,
  events,
  weeklyHours,
  overrides,
  onDayPress,
  onEventPress,
  bottomInset = 0,
}: Props) {
  // One list for the whole grid rather than a lookup per block — the
  // query is cached, so every week reuses the same fetch.
  const { fromMinor } = useFormatMoney();
  const { data: services = [] } = useServices();
  const serviceNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const svc of services) map.set(svc.id, svc.name);
    return map;
  }, [services]);

  const days = useMemo(() => {
    const start = startOfWeek(week, { weekStartsOn: 0 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [week]);

  const columnWidth = (width - TIME_GUTTER_WIDTH) / 7;

  const { start: startHour, end: endHour } = useMemo(
    () => visibleHourRange(weeklyHours, events),
    [weeklyHours, events],
  );

  const hours = useMemo(
    () => Array.from({ length: endHour - startHour }, (_, i) => startHour + i),
    [startHour, endHour],
  );

  const gridHeight = hours.length * HOUR_HEIGHT;

  // One pass over events instead of filtering per column.
  const eventsByDate = useMemo(() => {
    const map = new Map<string, ScheduleEvent[]>();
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
    <View style={{ width }}>
      {/* Day headers stay put while the hours scroll under them. */}
      <View style={styles.headerRow}>
        <View style={{ width: TIME_GUTTER_WIDTH }} />
        {days.map((day) => {
          const today = isToday(day);
          return (
            <Pressable
              key={day.toISOString()}
              style={[styles.dayHeader, { width: columnWidth }]}
              onPress={() => onDayPress(day)}
            >
              <Text
                style={[styles.dayInitial, today && styles.dayInitialToday]}
              >
                {WEEKDAY_INITIALS[getDay(day)]}
              </Text>
              <View style={[styles.dayNumber, today && styles.dayNumberToday]}>
                <Text
                  style={[
                    styles.dayNumberText,
                    today && styles.dayNumberTextToday,
                  ]}
                >
                  {format(day, "d")}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <KeyboardAwareScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: GRID_TOP_PADDING,
          paddingBottom: 32 + bottomInset,
        }}
      >
        <View style={{ height: gridHeight, flexDirection: "row" }}>
          {/* Hour labels sit in their own gutter, each aligned to the
              line it names rather than centred in the band below it. */}
          <View style={{ width: TIME_GUTTER_WIDTH }}>
            {hours.map((hour, i) => (
              <View key={hour} style={[styles.hourLabelWrap, { top: i * HOUR_HEIGHT }]}>
                <Text style={styles.hourLabel}>{hourLabel(hour)}</Text>
              </View>
            ))}
          </View>

          {days.map((day) => {
            const dateStr = format(day, "yyyy-MM-dd");
            const dayEvents = eventsByDate.get(dateStr) ?? [];
            const override = overridesByDate.get(dateStr);
            const hasDefaultSlots =
              (slotsByWeekday.get(getDay(day))?.length ?? 0) > 0;
            const isClosed = override ? override.isClosed : !hasDefaultSlots;

            return (
              <View
                key={day.toISOString()}
                style={[
                  styles.dayColumn,
                  { width: columnWidth, height: gridHeight },
                  isClosed && styles.dayColumnClosed,
                ]}
              >
                {/* Hour lines. Drawn per column rather than as one
                    full-width overlay so a closed day's tint sits
                    underneath them. */}
                {hours.map((hour, i) => (
                  <Pressable
                    key={hour}
                    style={[styles.hourCell, { top: i * HOUR_HEIGHT }]}
                    onPress={() => onDayPress(day)}
                  />
                ))}

                {dayEvents.map((event) => {
                  const from = new Date(event.startAt);
                  const to = new Date(event.endAt);
                  const top =
                    ((minutesSinceMidnight(from) - startHour * 60) / 60) *
                    HOUR_HEIGHT;
                  const height = Math.max(
                    MIN_EVENT_HEIGHT,
                    ((to.getTime() - from.getTime()) / 3_600_000) * HOUR_HEIGHT,
                  );
                  const chip = chipColorFor(event.status);
                  const serviceName = event.serviceId
                    ? serviceNames.get(event.serviceId)
                    : undefined;

                  return (
                    <Pressable
                      key={event.id}
                      style={[
                        styles.event,
                        {
                          top,
                          height,
                          backgroundColor: chip.bg,
                          borderLeftColor: chip.text,
                        },
                      ]}
                      onPress={() =>
                        event.appointmentId && onEventPress(event.appointmentId)
                      }
                    >
                      {/* Name, time, then service — in full. A block is
                          at least MIN_EVENT_HEIGHT tall whatever the
                          booking's duration, so all three always fit and
                          a customer is never shown as "Alexand…". */}
                      <Text style={[styles.eventTitle, { color: chip.text }]}>
                        {firstName(event.title)}
                      </Text>
                      <Text style={[styles.eventTime, { color: chip.text }]}>
                        {format(from, "HH:mm")}
                      </Text>
                      {!!serviceName && (
                        <Text
                          style={[styles.eventService, { color: chip.text }]}
                        >
                          {serviceName}
                        </Text>
                      )}
                      {/* Null for a custom-priced service with no amount
                          agreed yet — showing a zero there would claim
                          the booking is free. */}
                      {event.priceMinor != null && (
                        <Text
                          style={[styles.eventPrice, { color: chip.text }]}
                        >
                          {fromMinor(event.priceMinor, event.currency)}
                        </Text>
                      )}
                    </Pressable>
                  );
                })}

                {/* Now-line, on today's column only. */}
                {isToday(day) && (
                  <NowLine startHour={startHour} endHour={endHour} />
                )}
              </View>
            );
          })}
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
});

/** The current time, drawn only while it falls inside the visible hours —
 * outside them it would pin to an edge and read as a real boundary. */
function NowLine({ startHour, endHour }: { startHour: number; endHour: number }) {
  const now = new Date();
  const minutes = minutesSinceMidnight(now);
  if (minutes < startHour * 60 || minutes > endHour * 60) return null;

  const top = ((minutes - startHour * 60) / 60) * HOUR_HEIGHT;
  return <View style={[styles.nowLine, { top }]} pointerEvents="none" />;
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  dayHeader: { alignItems: "center", gap: 4 },
  dayInitial: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.foregroundMuted,
  },
  dayInitialToday: { color: Colors.primary },
  dayNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  dayNumberToday: { backgroundColor: Colors.primary },
  dayNumberText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  dayNumberTextToday: { color: "#fff" },


  hourLabelWrap: {
    position: "absolute",
    right: 8,
    // Lifts the label so its centre sits on the hour line it names.
    marginTop: -7,
  },
  hourLabel: { fontSize: 11, color: Colors.foregroundMuted },

  dayColumn: {
    borderLeftWidth: 1,
    borderLeftColor: Colors.borderFaint,
  },
  dayColumnClosed: { backgroundColor: Colors.muted },
  hourCell: {
    position: "absolute",
    left: 0,
    right: 0,
    height: HOUR_HEIGHT,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },

  event: {
    position: "absolute",
    left: 2,
    right: 2,
    borderRadius: 4,
    borderLeftWidth: 3,
    paddingHorizontal: 4,
    paddingVertical: 3,
    // Separates the four lines from each other rather than padding the
    // block's outer edges — the crowding was between name, time, service
    // and price, not against the border.
    gap: 2,
  },
  eventTitle: { fontSize: 11, fontWeight: "600", lineHeight: 13 },
  eventTime: { fontSize: 10, lineHeight: 12, opacity: 0.8 },
  eventService: { fontSize: 10, lineHeight: 12, opacity: 0.65 },
  eventPrice: { fontSize: 10, fontWeight: "600", lineHeight: 12 },

  nowLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: Colors.error,
  },
});
