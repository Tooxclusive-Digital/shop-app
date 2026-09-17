import { View, Text, Pressable, StyleSheet } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { TimeField } from "@/shared/ui/time-field";
import { useServices } from "@/features/booking/services/hooks/use-services";
import {
  useDateOverrides,
  useCreateDateOverride,
  useDeleteDateOverride,
} from "@/features/booking/resources/hooks/use-availability";
import type { WeeklyHoursSlot } from "@/features/booking/resources/types/resource.type";
import type { ScheduleEvent } from "../types/schedule-event.type";
import { chipColorFor, statusLabel } from "@/features/booking/appointments/config/status-colors";

type Props = {
  open: boolean;
  onClose: () => void;
  date: Date | null;
  resourceId: string | null;
  weeklyHours: WeeklyHoursSlot[];
  events: ScheduleEvent[];
  onViewEvent: (appointmentId: string) => void;
};

// Local-time formatting, not toISOString() (which converts to UTC) — a
// device ahead of UTC can have local midnight on, say, the 20th fall on
// the 19th in UTC, so a UTC-based format here saved date overrides
// against the wrong day relative to what month-grid.tsx (which formats
// entirely in local time) displays as "this day" in the calendar grid.
function ymd(d: Date) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function DayDetailSheet({
  open,
  onClose,
  date,
  resourceId,
  weeklyHours,
  events,
  onViewEvent,
}: Props) {
  const { data: overrides = [] } = useDateOverrides(resourceId);
  const { data: services = [] } = useServices();
  const serviceNames = new Map(services.map((svc) => [svc.id, svc.name]));
  const createOverride = useCreateDateOverride(resourceId ?? "");
  const deleteOverride = useDeleteDateOverride(resourceId ?? "");
  const [customHoursOpen, setCustomHoursOpen] = useState(false);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("18:00");

  if (!date) {
    return (
      <SheetModal visible={open} onClose={onClose}>
        <View />
      </SheetModal>
    );
  }

  const dateStr = ymd(date);
  const override = overrides.find((o) => o.date === dateStr);
  const dayOfWeek = date.getDay();
  const defaultSlots = weeklyHours.filter(
    (s) => s.dayOfWeek === dayOfWeek && s.isActive,
  );
  const isOpenByDefault = defaultSlots.length > 0;

  const dayEvents = events
    .filter((e) => ymd(new Date(e.startAt)) === dateStr)
    .sort((a, b) => a.startAt.localeCompare(b.startAt));

  const isOpenNow = override ? !override.isClosed : isOpenByDefault;
  const isPastDay = date < new Date(new Date().setHours(0, 0, 0, 0));
  const isSubmitting =
    createOverride.isPending || deleteOverride.isPending;

  const closeDay = () => createOverride.mutate({ date: dateStr, isClosed: true });
  const reopenDay = () => {
    if (override) deleteOverride.mutate(override.id);
  };
  const saveCustomHours = () => {
    createOverride.mutate(
      { date: dateStr, isClosed: false, startTime, endTime },
      { onSuccess: () => setCustomHoursOpen(false) },
    );
  };

  const availabilityText = override
    ? override.isClosed
      ? "Closed (override)"
      : `Open ${override.startTime?.slice(0, 5)} – ${override.endTime?.slice(0, 5)} (override)`
    : isOpenByDefault
      ? `Open ${defaultSlots[0].startTime.slice(0, 5)} – ${defaultSlots[defaultSlots.length - 1].endTime.slice(0, 5)}`
      : "Closed (no weekly hours set for this day)";

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      keyboardAvoiding
      padded={false}
      sheetStyle={{ maxHeight: "88%" }}
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            {date.toLocaleDateString(undefined, {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </Text>
          <Text style={styles.subtitle}>{availabilityText}</Text>
        </View>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.placeholder} />
        </Pressable>
      </View>

      <View style={styles.body}>
        <Text style={styles.sectionTitle}>Appointments</Text>
        {dayEvents.length === 0 ? (
          <Text style={styles.emptyText}>No appointments on this day.</Text>
        ) : (
          <View style={{ gap: 8 }}>
            {dayEvents.map((e) => {
              const chip = chipColorFor(e.status);
              return (
                <Pressable
                  key={e.id}
                  style={styles.eventRow}
                  onPress={() => e.appointmentId && onViewEvent(e.appointmentId)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.eventTitle}>{e.title}</Text>
                    {!!e.serviceId && !!serviceNames.get(e.serviceId) && (
                      <Text style={styles.eventService}>
                        {serviceNames.get(e.serviceId)}
                      </Text>
                    )}
                    <Text style={styles.eventTime}>
                      {new Date(e.startAt).toLocaleTimeString(undefined, {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      –{" "}
                      {new Date(e.endAt).toLocaleTimeString(undefined, {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: chip.bg }]}>
                    <Text style={[styles.badgeText, { color: chip.text }]}>
                      {statusLabel(e.status)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={styles.availabilityBox}>
          <Text style={styles.sectionTitle}>Availability</Text>

          {isPastDay ? (
            <Text style={styles.emptyText}>
              This day has passed — availability can&apos;t be edited.
            </Text>
          ) : (
            <>
              <View style={styles.actionsRow}>
                {isOpenNow ? (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onPress={closeDay}
                      loading={isSubmitting}
                    >
                      Close this day
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onPress={() => setCustomHoursOpen((v) => !v)}
                      disabled={isSubmitting}
                    >
                      Set custom hours
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onPress={() => setCustomHoursOpen((v) => !v)}
                    disabled={isSubmitting}
                  >
                    Open this day
                  </Button>
                )}

                {override && (
                  <Button
                    variant="outline"
                    size="sm"
                    onPress={reopenDay}
                    loading={isSubmitting}
                  >
                    Remove override
                  </Button>
                )}
              </View>

              {customHoursOpen && (
                <View style={styles.hoursRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.hoursLabel}>From</Text>
                    <TimeField
                      value={startTime}
                      onChange={setStartTime}
                      placeholder="Start time"
                      disabled={isSubmitting}
                      accessibilityLabel="Custom hours start time"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.hoursLabel}>Until</Text>
                    <TimeField
                      value={endTime}
                      onChange={setEndTime}
                      placeholder="End time"
                      disabled={isSubmitting}
                      accessibilityLabel="Custom hours end time"
                    />
                  </View>
                  <Button
                    size="sm"
                    onPress={saveCustomHours}
                    loading={isSubmitting}
                  >
                    Save
                  </Button>
                </View>
              )}
            </>
          )}
        </View>
      </View>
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
  title: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  subtitle: { fontSize: 12, color: Colors.foregroundMuted, marginTop: 2 },
  body: { padding: 16, gap: 16 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 8,
  },
  emptyText: { fontSize: 13, color: Colors.foregroundMuted },
  eventRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  eventTitle: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  eventTime: { fontSize: 12, color: Colors.foregroundMuted, marginTop: 2 },
  eventService: { fontSize: 12, color: Colors.foregroundMuted, marginTop: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: "600" },
  availabilityBox: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 12,
  },
  actionsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  hoursRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginTop: 12,
  },
  hoursLabel: { fontSize: 11, color: Colors.foregroundMuted, marginBottom: 4 },
});
