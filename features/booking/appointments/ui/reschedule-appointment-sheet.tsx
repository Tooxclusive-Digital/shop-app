import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { useMemo, useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { Toggle } from "@/shared/ui/toggle";
import { SheetModal } from "@/shared/ui/sheet-modal";
import {
  useAppointmentAvailability,
  useRescheduleAppointment,
} from "../hooks/use-appointments";
import type { Appointment } from "../types/appointment.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type Props = {
  open: boolean;
  onClose: () => void;
  appointment: Appointment;
};

// No native date-picker dependency in this app (only date-fns for
// formatting) — a scrollable row of the next N days is the established
// dependency-free pattern here, same spirit as admin's <input type="date">
// but without adding a new package for one screen.
const DAYS_AHEAD = 21;

function buildDayOptions() {
  const days: { iso: string; date: Date }[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    days.push({ iso: d.toISOString().slice(0, 10), date: d });
  }
  return days;
}

/**
 * Move an appointment to a new time — mirrors admin's
 * reschedule-appointment-sheet.tsx. Slots come from the same availability
 * the booking flow uses, so working hours, closures and buffers are
 * honoured rather than re-implemented. The force override exists because
 * merchants do squeeze people in — without it they'd cancel and rebook,
 * losing the deposit trail.
 */
export function RescheduleAppointmentSheet({
  open,
  onClose,
  appointment,
}: Props) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<{
    startAt: string;
    resourceId: string;
  } | null>(null);
  const [force, setForce] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dayOptions = useMemo(() => buildDayOptions(), []);

  const { slots, isLoading: slotsLoading } = useAppointmentAvailability({
    serviceId: appointment.serviceId,
    date: selectedDate,
  });

  const reschedule = useRescheduleAppointment(appointment.id);

  const handleOpen = () => {
    setSelectedDate(null);
    setSelectedSlot(null);
    setForce(false);
    setError(null);
  };

  const handleSubmit = async () => {
    if (!selectedSlot) {
      setError("Pick a new date and time");
      return;
    }
    setError(null);
    try {
      await reschedule.mutateAsync({
        startAt: selectedSlot.startAt,
        resourceId: selectedSlot.resourceId || undefined,
        force,
      });
      onClose();
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ??
          "Could not reschedule — please try again.",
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
                onPress={() => {
                  setSelectedDate(iso);
                  // The chosen slot belongs to the old date, so it
                  // cannot survive a date change.
                  setSelectedSlot(null);
                }}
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

        {selectedDate && (
          <>
            <Text style={styles.label}>New time</Text>
            {slotsLoading ? (
              <Text style={styles.helperText}>Loading times…</Text>
            ) : slots.length === 0 ? (
              <Text style={styles.helperText}>
                No times available on this date.
              </Text>
            ) : (
              <View style={styles.slotGrid}>
                {slots.map((slot) => {
                  const key = `${slot.startAt}|${slot.resourceId}`;
                  const active =
                    selectedSlot &&
                    selectedSlot.startAt === slot.startAt &&
                    selectedSlot.resourceId === slot.resourceId;
                  return (
                    <Pressable
                      key={key}
                      style={[styles.slotChip, active && styles.slotChipActive]}
                      onPress={() =>
                        setSelectedSlot({
                          startAt: slot.startAt,
                          resourceId: slot.resourceId,
                        })
                      }
                    >
                      <Text
                        style={[
                          styles.slotChipText,
                          active && styles.slotChipTextActive,
                        ]}
                      >
                        {new Date(slot.startAt).toLocaleTimeString(undefined, {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </>
        )}

        <View style={styles.forceRow}>
          <Toggle value={force} onValueChange={setForce} />
          <Text style={styles.forceLabel}>
            Allow a time outside usual availability
          </Text>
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
  helperText: { fontSize: 13, color: Colors.foregroundMuted },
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
  slotGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  slotChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
  },
  slotChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  slotChipText: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  slotChipTextActive: { color: "#fff" },
  forceRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
  forceLabel: { flex: 1, fontSize: 13, color: Colors.foregroundMuted },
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
