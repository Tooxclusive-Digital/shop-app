import { useMemo } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { format, isToday, isTomorrow, addDays } from "date-fns";
import { Colors } from "@/shared/constants/colors";
import { SectionHeading } from "@/shared/ui/section-heading";
import { StatusDot } from "@/shared/ui/status-dot";
import { HomeNeedsYou } from "@/features/analytics/home/ui/home-needs-you";
import { useAppointments } from "../hooks/use-appointments";
import { useServices } from "@/features/booking/services/hooks/use-services";
import { chipColorFor, statusLabel } from "../config/status-colors";
import type { Appointment } from "../types/appointment.type";

/** How far ahead Home looks. A fortnight is enough to be useful without
 * the list becoming a second calendar. */
const LOOKAHEAD_DAYS = 14;
const MAX_ROWS = 4;
const CALENDAR = "/(drawer)/(tabs)/calendar";

/** "Today"/"Tomorrow" where they apply; a date makes them do the sums. */
function dayLabel(date: Date) {
  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  return format(date, "EEE d MMM");
}

function BookingRow({
  appointment,
  serviceName,
  last,
}: {
  appointment: Appointment;
  serviceName?: string;
  last: boolean;
}) {
  const start = new Date(appointment.startAt);
  return (
    <Pressable
      onPress={() => router.push(CALENDAR as never)}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.row,
        !last && styles.divider,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.time}>
        <Text style={styles.timeText}>{format(start, "HH:mm")}</Text>
        <Text style={styles.dayText}>{dayLabel(start)}</Text>
      </View>
      <View style={styles.main}>
        <Text style={styles.name} numberOfLines={1}>
          {appointment.guestName}
        </Text>
        {!!serviceName && (
          <Text style={styles.service} numberOfLines={1}>
            {serviceName}
          </Text>
        )}
      </View>
      {/* Only states that need attention are labelled: confirmed is the
          norm, and a label on every row hides the ones that matter. */}
      {appointment.status !== "confirmed" && (
        <StatusDot
          label={statusLabel(appointment.status)}
          color={chipColorFor(appointment.status).text}
        />
      )}
    </Pressable>
  );
}

/**
 * Home for a store that takes bookings, below the summary card: what's
 * waiting on the merchant (requests to accept, bookings not yet paid),
 * then the next few bookings (redesign, 2026-11-06). No stock, orders or
 * quick actions: a salon's day is its bookings.
 */
export function HomeBookings() {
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
        .filter((a) => a.status !== "cancelled" && a.status !== "completed")
        .sort((a, b) => a.startAt.localeCompare(b.startAt)),
    [appointments],
  );

  if (isLoading) return null;

  const pending = upcoming.filter((a) => a.status === "pending");
  const requests = pending.filter((a) => a.requiresApproval).length;
  const unpaid = pending.length - requests;
  const next = upcoming.slice(0, MAX_ROWS);

  return (
    <>
      <HomeNeedsYou
        items={[
          {
            key: "requests",
            icon: "inbox",
            title: "Booking requests",
            subtitle: "Waiting for you to accept",
            count: requests,
            route: CALENDAR,
          },
          {
            key: "unpaid",
            icon: "clock",
            title: "Not paid yet",
            subtitle: "Held until the customer pays",
            count: unpaid,
            route: CALENDAR,
          },
        ]}
      />
      {next.length > 0 && (
        <View style={styles.wrap}>
          <SectionHeading
            title="Coming up"
            action={{
              label: "Calendar",
              onPress: () => router.push(CALENDAR as never),
            }}
          />
          <View>
            {next.map((a, i) => (
              <BookingRow
                key={a.id}
                appointment={a}
                serviceName={serviceNames.get(a.serviceId)}
                last={i === next.length - 1}
              />
            ))}
          </View>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, gap: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 12,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  pressed: { opacity: 0.6 },
  time: { width: 64, gap: 2 },
  timeText: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  dayText: { fontSize: 12, color: Colors.foregroundMuted },
  main: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontSize: 15, fontWeight: "500", color: Colors.foreground },
  service: { fontSize: 13, color: Colors.foregroundMuted },
});
