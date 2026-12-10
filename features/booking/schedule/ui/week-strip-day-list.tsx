import { useMemo } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  addDays,
  addWeeks,
  format,
  isSameDay,
  isToday,
  startOfWeek,
} from "date-fns";
import { Colors } from "@/shared/constants/colors";
import { StatusDot } from "@/shared/ui/status-dot";
import { useServices } from "@/features/booking/services/hooks/use-services";
import {
  chipColorFor,
  statusLabel,
} from "@/features/booking/appointments/config/status-colors";
import type { ScheduleEvent } from "../types/schedule-event.type";

/** The week the strip shows, Monday first, as the redesign's K2. */
export function weekOf(day: Date) {
  return startOfWeek(day, { weekStartsOn: 1 });
}

/**
 * The calendar as a week strip over the chosen day's bookings (redesign
 * canvas K2): seven days with the chosen one filled, dots under days that
 * have bookings, arrows to move a week, then the day as rows of time,
 * who, what and with whom, and status. Tapping a row opens the booking.
 */
export function WeekStripDayList({
  day,
  onDayChange,
  events,
  staffNames,
  loading,
  bottomInset,
  onEventPress,
}: {
  day: Date;
  onDayChange: (day: Date) => void;
  events: ScheduleEvent[];
  /** Staff (resources) by id, for "Service · Amaka". */
  staffNames: Map<string, string>;
  loading: boolean;
  bottomInset: number;
  onEventPress: (appointmentId: string) => void;
}) {
  const { data: services = [] } = useServices();
  const serviceNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const svc of services) map.set(svc.id, svc.name);
    return map;
  }, [services]);

  const weekStart = weekOf(day);
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  // Cancelled bookings stay off the day: it's the day's work.
  const live = useMemo(
    () => events.filter((e) => e.status !== "cancelled"),
    [events],
  );
  const busy = (d: Date) => live.some((e) => isSameDay(new Date(e.startAt), d));
  const dayEvents = useMemo(
    () =>
      live
        .filter((e) => isSameDay(new Date(e.startAt), day))
        .sort((a, b) => a.startAt.localeCompare(b.startAt)),
    [live, day],
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.strip}>
        <Pressable
          onPress={() => onDayChange(addWeeks(day, -1))}
          hitSlop={8}
          style={styles.arrow}
          accessibilityLabel="Previous week"
        >
          <Feather name="chevron-left" size={18} color={Colors.foregroundMuted} />
        </Pressable>
        {days.map((d) => {
          const selected = isSameDay(d, day);
          return (
            <Pressable
              key={d.toISOString()}
              onPress={() => onDayChange(d)}
              style={[styles.day, selected && styles.daySelected]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={format(d, "EEEE d MMMM")}
            >
              <Text style={[styles.dayName, selected && styles.dayNameOn]}>
                {format(d, "EEE")}
              </Text>
              <Text
                style={[
                  styles.dayNum,
                  selected && styles.dayNumOn,
                  !selected && isToday(d) && styles.today,
                ]}
              >
                {format(d, "d")}
              </Text>
              <View
                style={[
                  styles.dot,
                  busy(d) && (selected ? styles.dotOn : styles.dotBusy),
                ]}
              />
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => onDayChange(addWeeks(day, 1))}
          hitSlop={8}
          style={styles.arrow}
          accessibilityLabel="Next week"
        >
          <Feather name="chevron-right" size={18} color={Colors.foregroundMuted} />
        </Pressable>
      </View>

      <View style={styles.dayHead}>
        <Text style={styles.dayTitle}>{format(day, "EEEE d MMMM")}</Text>
        {!loading && (
          <Text style={styles.count}>
            {dayEvents.length === 1
              ? "1 booking"
              : `${dayEvents.length} bookings`}
          </Text>
        )}
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomInset + 16 }}
        showsVerticalScrollIndicator={false}
      >
        {!loading && dayEvents.length === 0 ? (
          <Text style={styles.empty}>No bookings this day.</Text>
        ) : (
          dayEvents.map((e, i) => {
            const service = e.serviceId ? serviceNames.get(e.serviceId) : null;
            const staff = e.resourceId ? staffNames.get(e.resourceId) : null;
            return (
              <Pressable
                key={e.id}
                onPress={() => e.appointmentId && onEventPress(e.appointmentId)}
                style={({ pressed }) => [
                  styles.row,
                  i > 0 && styles.divider,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.time}>
                  {format(new Date(e.startAt), "HH:mm")}
                </Text>
                <View style={styles.info}>
                  <Text style={styles.who} numberOfLines={1}>
                    {e.title || "Booking"}
                  </Text>
                  {service || staff ? (
                    <Text style={styles.what} numberOfLines={1}>
                      {[service, staff].filter(Boolean).join(" · ")}
                    </Text>
                  ) : null}
                </View>
                <StatusDot
                  label={statusLabel(e.status)}
                  color={chipColorFor(e.status).text}
                />
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: 16 },
  strip: { flexDirection: "row", alignItems: "center", gap: 2 },
  arrow: { width: 24, alignItems: "center" },
  day: {
    flex: 1,
    height: 62,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  daySelected: { backgroundColor: Colors.primary },
  dayName: { fontSize: 12, color: Colors.foregroundMuted },
  dayNameOn: { color: "rgba(255,255,255,0.85)" },
  dayNum: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  dayNumOn: { color: "#ffffff" },
  today: { color: Colors.primary },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "transparent" },
  dotBusy: { backgroundColor: Colors.primary },
  dotOn: { backgroundColor: "#ffffff" },
  dayHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
    marginBottom: 4,
  },
  dayTitle: { fontSize: 13, fontWeight: "600", color: Colors.foregroundMuted },
  count: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    fontVariant: ["tabular-nums"],
  },
  empty: { fontSize: 14, color: Colors.foregroundMuted, paddingVertical: 16 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 12,
  },
  divider: { borderTopWidth: 1, borderTopColor: Colors.borderLight },
  pressed: { opacity: 0.6 },
  time: {
    width: 48,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  info: { flex: 1, minWidth: 0, gap: 3 },
  who: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  what: { fontSize: 13, color: Colors.foregroundMuted },
});
