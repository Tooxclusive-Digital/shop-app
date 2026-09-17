import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useState } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { useUpdateAppointmentStatus } from "../hooks/use-appointments";
import { useService } from "@/features/booking/services/hooks/use-services";
import type { Appointment } from "../types/appointment.type";
import { chipColorFor, statusLabel } from "../config/status-colors";
import { DepositReceivedSheet } from "./deposit-received-sheet";
import { RescheduleAppointmentSheet } from "./reschedule-appointment-sheet";
import { AppointmentActionsMenuSheet } from "./appointment-actions-menu-sheet";

type Props = {
  open: boolean;
  onClose: () => void;
  appointment: Appointment | null;
  /** True while the appointment is still being fetched — without this the
   * sheet can't tell "not loaded yet" from "genuinely nothing to show",
   * and renders an empty sheet either way. */
  isLoading?: boolean;
  isError?: boolean;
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

export function AppointmentDetailSheet({
  open,
  onClose,
  appointment,
  isLoading,
  isError,
}: Props) {
  const { fromMinor } = useFormatMoney();
  const [cancelReason, setCancelReason] = useState("");
  const [depositSheetOpen, setDepositSheetOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const updateStatus = useUpdateAppointmentStatus(appointment?.id ?? "");
  // Appointments store only serviceId — the name is fetched separately.
  // Declared above the early return so hook order stays stable while
  // the appointment itself is still loading.
  const { data: service } = useService(appointment?.serviceId ?? null);

  // The sheet opens the instant an appointment id is set, but the detail
  // fetch hasn't resolved yet — previously this rendered an empty <View />,
  // so the sheet slid up completely blank and stayed that way if the
  // request was slow or failed.
  if (!appointment) {
    return (
      <SheetModal visible={open} onClose={onClose}>
        <View style={styles.placeholder}>
          {isError ? (
            <>
              <Feather
                name="alert-circle"
                size={22}
                color={Colors.error}
              />
              <Text style={styles.placeholderText}>
                Couldn&apos;t load this booking. Close and try again.
              </Text>
            </>
          ) : (
            <>
              <ActivityIndicator color={Colors.primary} />
              <Text style={styles.placeholderText}>Loading booking…</Text>
            </>
          )}
        </View>
      </SheetModal>
    );
  }

  const isApprovalRequest =
    appointment.status === "pending" && appointment.requiresApproval;
  const canConfirm = appointment.status === "pending";
  // Same rule the backend enforces: a finished or cancelled appointment
  // has no time left to move.
  const canReschedule =
    appointment.status !== "cancelled" && appointment.status !== "completed";
  const canCancel =
    appointment.status === "pending" || appointment.status === "confirmed";
  const canComplete = appointment.status === "confirmed";
  const canNoShow = appointment.status === "confirmed";
  const canConfirmDeposit =
    !!appointment.depositMinor &&
    appointment.paymentStatus === "pending" &&
    appointment.status !== "cancelled";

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
        <View style={styles.headerActions}>
          {(canReschedule || canComplete || canNoShow) && (
            <Pressable onPress={() => setMoreMenuOpen(true)} hitSlop={8}>
              <Feather
                name="more-horizontal"
                size={22}
                color={Colors.placeholder}
              />
            </Pressable>
          )}
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>
      </View>

      <View style={styles.body}>
        {!!service?.name && (
          <Row
            label="Service"
            value={
              service.durationMinutes
                ? `${service.name} · ${service.durationMinutes} min`
                : service.name
            }
          />
        )}

        <View style={styles.row}>
          <Text style={styles.rowLabel}>Status</Text>
          <View style={[styles.badge, { backgroundColor: chip.bg }]}>
            <Text style={[styles.badgeText, { color: chip.text }]}>
              {isApprovalRequest
                ? "Awaiting approval"
                : statusLabel(appointment.status)}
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
          <View style={styles.block}>
            <Row
              label="Deposit"
              value={`${fromMinor(appointment.depositMinor, appointment.currency)} (${appointment.depositPercent}%) — ${appointment.paymentStatus === "succeeded" ? "Received" : appointment.paymentStatus === "reversed" ? "Reversed" : "Pending"}`}
            />
            {canConfirmDeposit && (
              <View style={styles.depositBtnRow}>
                <Button
                  size="sm"
                  variant="outline"
                  fullWidth={false}
                  onPress={() => setDepositSheetOpen(true)}
                >
                  Mark deposit received
                </Button>
              </View>
            )}
            {appointment.orderId && (
              <Pressable
                style={styles.linkBtn}
                onPress={() => {
                  onClose();
                  router.push(`/orders/${appointment.orderId}` as any);
                }}
                hitSlop={8}
              >
                <Text style={styles.linkBtnText}>View order</Text>
              </Pressable>
            )}
          </View>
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
              {isApprovalRequest
                ? "Decline reason (optional)"
                : "Cancellation reason (optional, if cancelling)"}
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
            onPress={() =>
              Alert.alert(
                isApprovalRequest
                  ? "Accept this booking request?"
                  : "Confirm this appointment?",
                isApprovalRequest
                  ? `${appointment.guestName}'s request for ${formatDateTime(appointment.startAt)} will be confirmed and they'll be notified.`
                  : `${appointment.guestName}'s appointment on ${formatDateTime(appointment.startAt)} will be confirmed.`,
                [
                  { text: "Go back", style: "cancel" },
                  {
                    text: isApprovalRequest ? "Yes, accept it" : "Yes, confirm it",
                    onPress: () => act("confirmed"),
                  },
                ],
              )
            }
            loading={isSubmitting}
            style={styles.footerBtn}
          >
            {isApprovalRequest ? "Accept" : "Confirm"}
          </Button>
        )}
        {canCancel && (
          <Button
            variant="destructive"
            onPress={() =>
              Alert.alert(
                isApprovalRequest
                  ? "Decline this booking request?"
                  : "Cancel this appointment?",
                isApprovalRequest
                  ? `${appointment.guestName}'s request for ${formatDateTime(appointment.startAt)} will be declined, the slot released, and they'll be notified.`
                  : `${appointment.guestName}'s appointment on ${formatDateTime(appointment.startAt)} will be cancelled and the slot released. This cannot be undone.`,
                [
                  { text: "Go back", style: "cancel" },
                  {
                    text: isApprovalRequest ? "Yes, decline it" : "Yes, cancel it",
                    style: "destructive",
                    onPress: () => act("cancelled", cancelReason || undefined),
                  },
                ],
              )
            }
            loading={isSubmitting}
            style={styles.footerBtn}
          >
            {isApprovalRequest ? "Decline" : "Cancel"}
          </Button>
        )}
      </View>

      <DepositReceivedSheet
        open={depositSheetOpen}
        onClose={() => setDepositSheetOpen(false)}
        appointmentId={appointment.id}
        guestName={appointment.guestName}
        depositMinor={appointment.depositMinor ?? 0}
        currency={appointment.currency}
      />

      {rescheduleOpen && (
        <RescheduleAppointmentSheet
          open={rescheduleOpen}
          onClose={() => setRescheduleOpen(false)}
          appointment={appointment}
        />
      )}

      <AppointmentActionsMenuSheet
        open={moreMenuOpen}
        onClose={() => setMoreMenuOpen(false)}
        guestName={appointment.guestName}
        items={[
          ...(canReschedule
            ? [
                {
                  label: "Reschedule",
                  icon: "clock" as const,
                  onPress: () => setRescheduleOpen(true),
                },
              ]
            : []),
          ...(canComplete
            ? [
                {
                  label: "Mark completed",
                  icon: "check-circle" as const,
                  onPress: () =>
                    Alert.alert(
                      "Mark this appointment completed?",
                      `${appointment.guestName}'s appointment will be marked as completed.`,
                      [
                        { text: "Go back", style: "cancel" },
                        {
                          text: "Yes, mark completed",
                          onPress: () => act("completed"),
                        },
                      ],
                    ),
                },
              ]
            : []),
          ...(canNoShow
            ? [
                {
                  label: "Mark no-show",
                  icon: "user-x" as const,
                  destructive: true,
                  onPress: () =>
                    Alert.alert(
                      "Mark this appointment as no-show?",
                      `${appointment.guestName} will be marked as a no-show for this appointment.`,
                      [
                        { text: "Go back", style: "cancel" },
                        {
                          text: "Yes, mark no-show",
                          onPress: () => act("no_show"),
                        },
                      ],
                    ),
                },
              ]
            : []),
        ]}
      />
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 40,
  },
  placeholderText: {
    fontSize: 14,
    color: Colors.foregroundMuted,
    textAlign: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 16 },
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
    gap: 8,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  // Two per row instead of stacking every action full-width — 5
  // potential actions (Confirm/Accept, Mark completed, Mark no-show,
  // Cancel/Decline, Reschedule) made a single wrapping row too tall.
  // 48% (not 50%) leaves room for the row's `gap` between the pair.
  footerBtn: { flexBasis: "48%", flexGrow: 1 },
  linkBtn: { alignSelf: "flex-end", marginTop: 2 },
  depositBtnRow: { alignItems: "flex-end", marginTop: 4 },
  linkBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.primary,
    textDecorationLine: "underline",
  },
});
