import { View, Text, Pressable, StyleSheet, TextInput, Alert } from "react-native";
import { useState, useEffect } from "react";
import { useWeeklyHours, useSetWeeklyHours } from "../hooks/use-availability";
import { Button } from "@/shared/ui/button";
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
            <TextInput
              style={[styles.timeInput, !day.isActive && styles.timeInputDisabled]}
              value={day.startTime}
              onChangeText={(v) => updateDay(day.dayOfWeek, { startTime: v })}
              placeholder="09:00"
              placeholderTextColor={Colors.placeholder}
              editable={day.isActive}
              keyboardType="numeric"
            />
            <Text style={styles.timeSep}>–</Text>
            <TextInput
              style={[styles.timeInput, !day.isActive && styles.timeInputDisabled]}
              value={day.endTime}
              onChangeText={(v) => updateDay(day.dayOfWeek, { endTime: v })}
              placeholder="18:00"
              placeholderTextColor={Colors.placeholder}
              editable={day.isActive}
              keyboardType="numeric"
            />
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
  timeInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 40,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
    textAlign: "center",
  },
  timeInputDisabled: { opacity: 0.5 },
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
