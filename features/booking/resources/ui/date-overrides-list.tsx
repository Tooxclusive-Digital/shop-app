import { View, Text, Pressable, StyleSheet, TextInput, Alert } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import {
  useDateOverrides,
  useCreateDateOverride,
  useDeleteDateOverride,
} from "../hooks/use-availability";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import type { DateOverride } from "../types/resource.type";

type Props = {
  resourceId: string;
};

export function DateOverridesList({ resourceId }: Props) {
  const { data: overrides = [], isLoading } = useDateOverrides(resourceId);
  const createOverride = useCreateDateOverride(resourceId);
  const deleteOverride = useDeleteDateOverride(resourceId);

  const [addOpen, setAddOpen] = useState(false);
  const [date, setDate] = useState("");
  const [isClosed, setIsClosed] = useState(true);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setDate("");
    setIsClosed(true);
    setStartTime("");
    setEndTime("");
    setReason("");
    setError(null);
  };

  const handleAdd = async () => {
    if (!date.trim()) {
      setError("Date is required");
      return;
    }
    if (!isClosed && (!startTime.trim() || !endTime.trim())) {
      setError("Start and end time are required for custom hours");
      return;
    }
    setError(null);

    try {
      await createOverride.mutateAsync({
        date: date.trim(),
        isClosed,
        startTime: isClosed ? undefined : startTime.trim(),
        endTime: isClosed ? undefined : endTime.trim(),
        reason: reason.trim() || undefined,
      });
      resetForm();
      setAddOpen(false);
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not add override — please try again.");
    }
  };

  const handleDelete = (override: DateOverride) => {
    Alert.alert(
      "Delete Override",
      `Remove the override for ${override.date}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteOverride.mutateAsync(override.id);
            } catch (e: any) {
              Alert.alert(
                "Error",
                getApiErrorMessage(e) ?? "Could not delete — please try again.",
              );
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Date Overrides</Text>
        <Pressable
          style={styles.addBtn}
          onPress={() => {
            resetForm();
            setAddOpen((v) => !v);
          }}
        >
          <Feather name={addOpen ? "x" : "plus"} size={16} color={Colors.primary} />
        </Pressable>
      </View>

      {addOpen && (
        <View style={styles.form}>
          <Text style={styles.label}>Date *</Text>
          <TextInput
            style={styles.input}
            value={date}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={Colors.placeholder}
            autoCapitalize="none"
            keyboardType="numeric"
          />

          <Pressable
            style={[styles.toggleRow, isClosed && styles.toggleRowActive]}
            onPress={() => setIsClosed(!isClosed)}
          >
            <View>
              <Text style={[styles.toggleLabel, isClosed && styles.toggleLabelActive]}>
                {isClosed ? "Closed" : "Custom Hours"}
              </Text>
              <Text style={styles.toggleDesc}>
                {isClosed ? "No bookings on this date" : "Bookings use the hours below"}
              </Text>
            </View>
            <View style={[styles.toggle, isClosed && styles.toggleOn]}>
              <View style={[styles.toggleThumb, isClosed && styles.toggleThumbOn]} />
            </View>
          </Pressable>

          {!isClosed && (
            <View style={styles.timeRow}>
              <TextInput
                style={styles.timeInput}
                value={startTime}
                onChangeText={setStartTime}
                placeholder="09:00"
                placeholderTextColor={Colors.placeholder}
                keyboardType="numeric"
              />
              <Text style={styles.timeSep}>–</Text>
              <TextInput
                style={styles.timeInput}
                value={endTime}
                onChangeText={setEndTime}
                placeholder="18:00"
                placeholderTextColor={Colors.placeholder}
                keyboardType="numeric"
              />
            </View>
          )}

          <Text style={styles.label}>Reason</Text>
          <TextInput
            style={styles.input}
            value={reason}
            onChangeText={setReason}
            placeholder="Optional, e.g. Public holiday"
            placeholderTextColor={Colors.placeholder}
          />

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button onPress={handleAdd} loading={createOverride.isPending} style={styles.addSubmitBtn}>
            Add Override
          </Button>
        </View>
      )}

      {isLoading ? (
        <SkeletonList count={3} RowComponent={() => <SkeletonListRow />} bare />
      ) : overrides.length === 0 ? (
        <Text style={styles.emptyText}>No date overrides yet</Text>
      ) : (
        overrides.map((override) => (
          <View key={override.id} style={styles.overrideRow}>
            <View style={styles.overrideInfo}>
              <View style={styles.overrideTopRow}>
                <Text style={styles.overrideDate}>{override.date}</Text>
                <View
                  style={[
                    styles.badge,
                    override.isClosed ? styles.badgeClosed : styles.badgeCustom,
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      override.isClosed ? styles.badgeTextClosed : styles.badgeTextCustom,
                    ]}
                  >
                    {override.isClosed
                      ? "Closed"
                      : `${override.startTime ?? "?"}–${override.endTime ?? "?"}`}
                  </Text>
                </View>
              </View>
              {override.reason && (
                <Text style={styles.overrideReason} numberOfLines={1}>
                  {override.reason}
                </Text>
              )}
            </View>
            <Pressable
              onPress={() => handleDelete(override)}
              hitSlop={8}
              style={styles.deleteBtn}
            >
              <Feather name="trash-2" size={16} color={Colors.error} />
            </Pressable>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingVertical: 12 },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  addBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  form: {
    marginBottom: 16,
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.card,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  toggleRowActive: { backgroundColor: Colors.errorLight, borderColor: Colors.error },
  toggleLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  toggleLabelActive: { color: Colors.error },
  toggleDesc: { fontSize: 11, color: Colors.placeholder, marginTop: 2 },
  toggle: {
    width: 40,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.border,
    padding: 2,
    justifyContent: "center",
  },
  toggleOn: { backgroundColor: Colors.error },
  toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.card },
  toggleThumbOn: { alignSelf: "flex-end" },
  timeRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  timeInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 40,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.card,
    textAlign: "center",
  },
  timeSep: { fontSize: 13, color: Colors.placeholder },
  errorBox: {
    marginTop: 12,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 12, color: Colors.error },
  addSubmitBtn: { marginTop: 14 },
  emptyText: { fontSize: 13, color: Colors.placeholder, textAlign: "center", paddingVertical: 16 },
  overrideRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    gap: 12,
  },
  overrideInfo: { flex: 1, gap: 3 },
  overrideTopRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  overrideDate: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  overrideReason: { fontSize: 12, color: Colors.foregroundMuted },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeClosed: { backgroundColor: Colors.errorLight },
  badgeCustom: { backgroundColor: Colors.primaryLight },
  badgeText: { fontSize: 11, fontWeight: "600" },
  badgeTextClosed: { color: Colors.error },
  badgeTextCustom: { color: Colors.primary },
  deleteBtn: { padding: 4 },
});
