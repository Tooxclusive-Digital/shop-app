import { View, Text, Pressable, StyleSheet, TextInput } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { useUpdateAppointmentStatus } from "../hooks/use-appointments";
import type { Appointment } from "../types/appointment.type";
import { chipColorFor, statusLabel } from "../config/status-colors";

type Props = {
  open: boolean;
  onClose: () => void;
  appointment: Appointment | null;
};

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export function AppointmentDetailSheet({ open, onClose, appointment }: Props) {
  const { fromMinor } = useFormatMoney();
  const [cancelReason, setCancelReason] = useState("");
  const updateStatus = useUpdateAppointmentStatus(appointment?.id ?? "");

  if (!appointment) {
    return (
      <SheetModal visible={open} onClose={onClose}>
        <View />
      </SheetModal>
    );
  }

  const canConfirm = appointment.status === "pending";
  const canCancel =
    appointment.status === "pending" || appointment.status === "confirmed";
  const canComplete = appointment.status === "confirmed";
  const canNoShow = appointment.status === "confirmed";

  const act = async (
    status: "confirmed" | "cancelled" | "completed" | "no_show",
    reason?: string,
  ) => {
    await updateStatus.mutateAsync({ status, cancellationReason: reason });
    setCancelReason("");
    if (status !== "confirmed") onClose();
  };

  const chip = chipColorFor(appointment.status);
  const isSubmitting = updateStatus.isPending;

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
          <Text style={styles.title}>{appointment.guestName}</Text>
          <Text style={styles.subtitle}>
            {formatDateTime(appointment.startAt)}
          </Text>
        </View>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.placeholder} />
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Status</Text>
          <View style={[styles.badge, { backgroundColor: chip.bg }]}>
            <Text style={[styles.badgeText, { color: chip.text }]}>
              {statusLabel(appointment.status)}
            </Text>
          </View>
        </View>

        <Row label="Email" value={appointment.guestEmail} />
        {appointment.guestPhone && (
          <Row label="Phone" value={appointment.guestPhone} />
        )}
        <Row label="Party size" value={String(appointment.partySize)} />

        {appointment.priceMinor !== null && (
          <Row
            label="Price"
            value={fromMinor(appointment.priceMinor, appointment.currency)}
          />
        )}

        {appointment.depositMinor && (
          <Row
            label="Deposit"
            value={`${fromMinor(appointment.depositMinor, appointment.currency)} (${appointment.depositPercent}%) — ${appointment.paymentStatus}`}
          />
        )}

        {!!appointment.metadata?.addons?.length && (
          <View style={styles.block}>
            <Text style={styles.blockLabel}>Add-ons requested</Text>
            <View style={styles.addonBox}>
              {appointment.metadata.addons.map((addon) => (
                <View key={addon.id} style={styles.addonRow}>
                  <Text style={styles.addonName}>{addon.name}</Text>
                  <Text style={styles.addonPrice}>
                    {fromMinor(addon.priceMinor, addon.currency)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {appointment.customerNote && (
          <View style={styles.block}>
            <Text style={styles.blockLabel}>Customer note</Text>
            <Text style={styles.noteBox}>{appointment.customerNote}</Text>
          </View>
        )}

        {appointment.status === "cancelled" &&
          appointment.cancellationReason && (
            <View style={styles.block}>
              <Text style={styles.blockLabel}>Cancellation reason</Text>
              <Text style={styles.noteBox}>
                {appointment.cancellationReason}
              </Text>
            </View>
          )}

        {canCancel && (
          <View style={styles.block}>
            <Text style={styles.blockLabel}>
              Cancellation reason (optional, if cancelling)
            </Text>
            <TextInput
              style={styles.textArea}
              value={cancelReason}
              onChangeText={setCancelReason}
              multiline
              numberOfLines={2}
              editable={!isSubmitting}
              placeholder="Optional"
              placeholderTextColor={Colors.placeholder}
            />
          </View>
        )}
      </View>

      <View style={styles.footer}>
        {canConfirm && (
          <Button
            onPress={() => act("confirmed")}
            loading={isSubmitting}
            style={styles.footerBtn}
          >
            Confirm
          </Button>
        )}
        {canComplete && (
          <Button
            variant="outline"
            onPress={() => act("completed")}
            loading={isSubmitting}
            style={styles.footerBtn}
          >
            Mark completed
          </Button>
        )}
        {canNoShow && (
          <Button
            variant="outline"
            onPress={() => act("no_show")}
            loading={isSubmitting}
            style={styles.footerBtn}
          >
            Mark no-show
          </Button>
        )}
        {canCancel && (
          <Button
            variant="destructive"
            onPress={() => act("cancelled", cancelReason || undefined)}
            loading={isSubmitting}
            style={styles.footerBtn}
          >
            Cancel
          </Button>
        )}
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
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  subtitle: { fontSize: 12, color: Colors.foregroundMuted, marginTop: 2 },
  body: { padding: 16, gap: 12 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowLabel: { fontSize: 13, color: Colors.foregroundMuted },
  rowValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 12, fontWeight: "600" },
  block: { gap: 6 },
  blockLabel: { fontSize: 12, color: Colors.foregroundMuted },
  addonBox: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  addonRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  addonName: { fontSize: 14, color: Colors.foreground },
  addonPrice: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  noteBox: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 10,
    fontSize: 14,
    color: Colors.foreground,
  },
  textArea: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 10,
    minHeight: 60,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
    textAlignVertical: "top",
  },
  footer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 8,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  footerBtn: { minWidth: 110 },
});
