import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { useState, useEffect } from "react";
import { useWeeklyHours, useSetWeeklyHours } from "../hooks/use-availability";
import { Button } from "@/shared/ui/button";
import { TimeField } from "@/shared/ui/time-field";
import { Colors } from "@/shared/constants/colors";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import type { SetWeeklyHoursPayload } from "../types/resource.type";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type DayState = {
  dayOfWeek: number;
  isActive: boolean;
  startTime: string;
  endTime: string;
};

function buildDefaultDays(): DayState[] {
  return DAY_LABELS.map((_, dayOfWeek) => ({
    dayOfWeek,
    // Mon–Fri active by default, weekends off — a reasonable starting point
    // for a brand-new resource with no hours configured yet.
    isActive: dayOfWeek >= 1 && dayOfWeek <= 5,
    startTime: "09:00",
    endTime: "18:00",
  }));
}

type Props = {
  resourceId: string;
};

export function WeeklyHoursEditor({ resourceId }: Props) {
  const { data: slots, isLoading } = useWeeklyHours(resourceId);
  const setWeeklyHours = useSetWeeklyHours(resourceId);
  const [days, setDays] = useState<DayState[]>(buildDefaultDays());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slots) return;
    setDays((prev) =>
      prev.map((day) => {
        const existing = slots.find((s) => s.dayOfWeek === day.dayOfWeek);
        if (!existing) return day;
        return {
          dayOfWeek: day.dayOfWeek,
          isActive: existing.isActive,
          startTime: existing.startTime,
          endTime: existing.endTime,
        };
      }),
    );
  }, [slots]);

  const updateDay = (dayOfWeek: number, patch: Partial<DayState>) => {
    setDays((prev) =>
      prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, ...patch } : d)),
    );
  };

  const handleSave = async () => {
    setError(null);

    // Caught here rather than by the backend: "HH:mm" strings compare
    // correctly as text, and an active day whose end is not after its
    // start is the one mistake the picker can't prevent.
    const invalid = days.find(
      (d) => d.isActive && d.startTime >= d.endTime,
    );
    if (invalid) {
      const message = `${DAY_LABELS[invalid.dayOfWeek]} ends before it starts.`;
      setError(message);
      Alert.alert("Check your hours", message);
      return;
    }

    // Inactive days still send their (placeholder) start/end times rather
    // than being omitted — the endpoint is a full-replace, and the type's
    // `isActive` is optional/advisory, so we keep every day's row present
    // and let `isActive: false` be the source of truth for "closed" rather
    // than relying on absence from the payload.
    const payload: SetWeeklyHoursPayload = {
      slots: days.map((d) => ({
        dayOfWeek: d.dayOfWeek,
        startTime: d.startTime,
        endTime: d.endTime,
        isActive: d.isActive,
      })),
    };

    try {
      await setWeeklyHours.mutateAsync(payload);
    } catch (e: any) {
      const message =
        getApiErrorMessage(e) ?? "Could not save weekly hours — please try again.";
      setError(message);
      Alert.alert("Error", message);
    }
  };

  if (isLoading) {
    return <SkeletonList count={7} RowComponent={() => <SkeletonListRow />} bare />;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Weekly Hours</Text>

      {days.map((day) => (
        <View key={day.dayOfWeek} style={styles.dayRow}>
          <Pressable
            style={styles.dayToggle}
            onPress={() => updateDay(day.dayOfWeek, { isActive: !day.isActive })}
          >
            <View style={[styles.toggle, day.isActive && styles.toggleOn]}>
              <View style={[styles.toggleThumb, day.isActive && styles.toggleThumbOn]} />
            </View>
            <Text style={styles.dayLabel}>{DAY_LABELS[day.dayOfWeek]}</Text>
          </Pressable>

          <View style={styles.timeRow}>
            <View style={styles.timeFieldWrap}>
              <TimeField
                value={day.startTime}
                onChange={(v) => updateDay(day.dayOfWeek, { startTime: v })}
                placeholder="Start time"
                disabled={!day.isActive}
                accessibilityLabel={`${DAY_LABELS[day.dayOfWeek]} start time`}
              />
            </View>
            <Text style={styles.timeSep}>–</Text>
            <View style={styles.timeFieldWrap}>
              <TimeField
                value={day.endTime}
                onChange={(v) => updateDay(day.dayOfWeek, { endTime: v })}
                placeholder="End time"
                disabled={!day.isActive}
                accessibilityLabel={`${DAY_LABELS[day.dayOfWeek]} end time`}
              />
            </View>
          </View>
        </View>
      ))}

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <Button
        onPress={handleSave}
        loading={setWeeklyHours.isPending}
        style={styles.saveBtn}
      >
        Save Weekly Hours
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingVertical: 12 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 10,
  },
  dayRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    gap: 12,
  },
  dayToggle: { flexDirection: "row", alignItems: "center", gap: 10, width: 90 },
  dayLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  toggle: {
    width: 40,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.border,
    padding: 2,
    justifyContent: "center",
  },
  toggleOn: { backgroundColor: Colors.success },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.card,
  },
  toggleThumbOn: { alignSelf: "flex-end" },
  timeRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  timeFieldWrap: { flex: 1 },
  timeSep: { fontSize: 13, color: Colors.placeholder },
  errorBox: {
    marginTop: 12,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  saveBtn: { marginTop: 16 },
});
