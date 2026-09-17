import { useMemo } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { format, isToday, isTomorrow, addDays } from "date-fns";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";
import { useAppointments } from "../hooks/use-appointments";
import { useServices } from "@/features/booking/services/hooks/use-services";
import { chipColorFor, statusLabel } from "../config/status-colors";
import type { Appointment } from "../types/appointment.type";

/** How far ahead the card looks. A fortnight is enough to be useful
 * without the list becoming a second calendar. */
const LOOKAHEAD_DAYS = 14;
const MAX_ROWS = 4;

/** "Today"/"Tomorrow" where they apply, since those are the two a
 * merchant reads most often and a date makes them do the arithmetic. */
function dayLabel(date: Date) {
  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  return format(date, "EEE d MMM");
}

function BookingRow({
  appointment,
  serviceName,
}: {
  appointment: Appointment;
  serviceName?: string;
}) {
  const start = new Date(appointment.startAt);
  const chip = chipColorFor(appointment.status);

  return (
    <View style={styles.row}>
      <View style={styles.timeCol}>
        <Text style={styles.dayText}>{dayLabel(start)}</Text>
        <Text style={styles.timeText}>{format(start, "HH:mm")}</Text>
      </View>

      <View style={styles.mainCol}>
        <Text style={styles.name} numberOfLines={1}>
          {appointment.guestName}
        </Text>
        {!!serviceName && (
          <Text style={styles.service} numberOfLines={1}>
            {serviceName}
          </Text>
        )}
      </View>

      {/* Only the states that need attention are labelled — a confirmed
          booking is the norm and a badge on every row would make the
          ones that need action harder to spot. */}
      {appointment.status !== "confirmed" && (
        <View style={[styles.badge, { backgroundColor: chip.bg }]}>
          <Text style={[styles.badgeText, { color: chip.text }]}>
            {statusLabel(appointment.status)}
          </Text>
        </View>
      )}
    </View>
  );
}

/**
 * The next few bookings, for merchants whose business is bookings.
 *
 * Home otherwise opens on commerce summary cards, which say nothing about
 * whether anyone is coming in today — the thing a salon or clinic checks
 * first. Cancelled and completed rows are filtered out: this is a list of
 * what is still going to happen.
 */
export function UpcomingBookingsCard() {
  const range = useMemo(() => {
    const now = new Date();
    return {
      from: format(now, "yyyy-MM-dd'T'HH:mm:ss"),
      to: format(addDays(now, LOOKAHEAD_DAYS), "yyyy-MM-dd'T'23:59:59"),
    };
  }, []);

  const { appointments, isLoading } = useAppointments(range);
  const { data: services = [] } = useServices();

  const serviceNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of services) map.set(s.id, s.name);
    return map;
  }, [services]);

  const upcoming = useMemo(
    () =>
      appointments
        .filter(
          (a) => a.status !== "cancelled" && a.status !== "completed",
        )
        .sort((a, b) => a.startAt.localeCompare(b.startAt))
        .slice(0, MAX_ROWS),
    [appointments],
  );

  // Nothing at all is not worth a card: an empty state here would sit
  // above Home's real content saying only that nothing is booked.
  if (isLoading || upcoming.length === 0) return null;

  return (
    <Card style={styles.card} padded={false}>
      {/* One destination for the whole card: a row opening its own sheet
          on top of Home put a booking's actions somewhere they can't be
          worked through — the calendar is where that happens. */}
      <Pressable
        onPress={() => router.push("/(drawer)/(tabs)/calendar" as never)}
        style={({ pressed }) => pressed && styles.cardPressed}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Upcoming bookings</Text>
          <View style={styles.seeAll}>
            <Text style={styles.seeAllText}>Calendar</Text>
            <Feather name="chevron-right" size={14} color={Colors.primary} />
          </View>
        </View>

        <View style={styles.rows}>
          {upcoming.map((appointment) => (
            <BookingRow
              key={appointment.id}
              appointment={appointment}
              serviceName={serviceNames.get(appointment.serviceId)}
            />
          ))}
        </View>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 6,
  },
  title: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  seeAll: { flexDirection: "row", alignItems: "center", gap: 2 },
  seeAllText: { fontSize: 12, fontWeight: "600", color: Colors.primary },

  rows: { paddingBottom: 6 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cardPressed: { opacity: 0.7 },
  timeCol: { width: 74 },
  dayText: { fontSize: 11, color: Colors.foregroundMuted },
  timeText: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  mainCol: { flex: 1, gap: 1 },
  name: { fontSize: 14, fontWeight: "500", color: Colors.foreground },
  service: { fontSize: 12, color: Colors.foregroundMuted },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: { fontSize: 10, fontWeight: "600" },
});
