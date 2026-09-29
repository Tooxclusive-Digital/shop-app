import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { TimeField } from "@/shared/ui/time-field";
import { useRescheduleAppointment } from "../hooks/use-appointments";
import type { Appointment } from "../types/appointment.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type Props = {
  open: boolean;
  onClose: () => void;
  appointment: Appointment;
};

// A scrollable row of the next N days rather than a date picker: the
// choice is always "soon", and a strip of tappable days is faster than
// opening a calendar to move something three days out.
const DAYS_AHEAD = 21;

function buildDayOptions() {
  const days: { iso: string; date: Date }[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    // format(), not toISOString(): d is local midnight, and toISOString()
    // converts to UTC first, so anywhere east of UTC reads back as the
    // previous day — in Lagos (UTC+1) tapping the 26th asked the backend
    // for the 25th, and the appointment moved to the wrong day.
    days.push({ iso: format(d, "yyyy-MM-dd"), date: d });
  }
  return days;
}

/**
 * Move an appointment to a new time — mirrors admin's
 * reschedule-appointment-sheet.tsx.
 *
 * Picks day + clock time directly, with no availability-slot grid in
 * between. There used to be one: it showed only in-hours slots, with a
 * toggle to reveal a free-form time for the (common) case of squeezing
 * someone in outside hours. In practice a merchant rescheduling already
 * knows the time they want — showing them a grid first and making them
 * discover the toggle to override it was a detour to the same
 * destination, not a safer path: the backend's overlap constraint is
 * what actually prevents double-booking, and it applies regardless of
 * how the time was chosen. So this always sends force: true — see
 * appointments.service.ts's reschedule() for why that is safe: without
 * it, the backend rejects anything not exactly matching a generated
 * slot boundary, which a free-typed time frequently would not, even
 * when it is genuinely inside working hours.
 */
export function RescheduleAppointmentSheet({
  open,
  onClose,
  appointment,
}: Props) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  // "HH:mm", seeded from the appointment's existing time so the picker
  // opens on something meaningful rather than "now", which is rarely the
  // time a merchant wants and reads as a stray default.
  const [customTime, setCustomTime] = useState(() =>
    format(new Date(appointment.startAt), "HH:mm"),
  );
  const [error, setError] = useState<string | null>(null);

  const dayOptions = useMemo(() => buildDayOptions(), []);

  const reschedule = useRescheduleAppointment(appointment.id);

  const handleOpen = () => {
    setSelectedDate(null);
    setCustomTime(format(new Date(appointment.startAt), "HH:mm"));
    setError(null);
  };

  const handleSubmit = async () => {
    if (!selectedDate) {
      setError("Pick a day");
      return;
    }
    const [y, m, d] = selectedDate.split("-").map(Number);
    // Local, not UTC — the picker's hours and minutes are what the
    // merchant read off the clock, and the backend takes a full ISO
    // instant, so the offset has to be this device's own.
    const startAt = new Date(
      y,
      m - 1,
      d,
      Number(customTime.slice(0, 2)),
      Number(customTime.slice(3, 5)),
      0,
      0,
    );
    setError(null);
    try {
      await reschedule.mutateAsync({
        startAt: startAt.toISOString(),
        resourceId: appointment.resourceId || undefined,
        force: true,
      });
      onClose();
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ?? "Could not reschedule — please try again.",
      );
    }
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      onShow={handleOpen}
      padded={false}
      showHandle
      sheetStyle={{ maxHeight: "85%" }}
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Reschedule appointment</Text>
          <Text style={styles.subtitle}>
            Currently{" "}
            {new Date(appointment.startAt).toLocaleString(undefined, {
              weekday: "short",
              day: "2-digit",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Text>
        </View>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.placeholder} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>New date</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dayRow}
        >
          {dayOptions.map(({ iso, date }) => {
            const active = iso === selectedDate;
            return (
              <Pressable
                key={iso}
                style={[styles.dayChip, active && styles.dayChipActive]}
                onPress={() => setSelectedDate(iso)}
              >
                <Text
                  style={[styles.dayChipDow, active && styles.dayChipTextActive]}
                >
                  {date.toLocaleDateString(undefined, { weekday: "short" })}
                </Text>
                <Text
                  style={[styles.dayChipNum, active && styles.dayChipTextActive]}
                >
                  {date.getDate()}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.customTimeWrap}>
          <Text style={styles.label}>New time</Text>
          <TimeField
            value={customTime}
            onChange={setCustomTime}
            accessibilityLabel="New appointment time"
          />
        </View>

        <Text style={styles.footNote}>
          The client is emailed the new time, and their calendar invite is
          updated automatically.
        </Text>

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Button onPress={handleSubmit} loading={reschedule.isPending}>
          Reschedule
        </Button>
      </ScrollView>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  subtitle: { fontSize: 12, color: Colors.foregroundMuted, marginTop: 2 },
  body: { padding: 20, gap: 12 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  dayRow: { gap: 8, paddingVertical: 2 },
  dayChip: {
    width: 52,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    alignItems: "center",
  },
  dayChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  dayChipDow: { fontSize: 11, color: Colors.foregroundMuted },
  dayChipNum: { fontSize: 15, fontWeight: "700", color: Colors.foreground, marginTop: 2 },
  dayChipTextActive: { color: "#fff" },
  customTimeWrap: { marginTop: 4, gap: 8 },
  footNote: { fontSize: 12, color: Colors.placeholder, lineHeight: 17 },
  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: Colors.error },
});
