import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { useContentWidth } from "@/shared/ui/content-container";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { useUpdateAppointmentStatus } from "../hooks/use-appointments";
import { useService } from "@/features/booking/services/hooks/use-services";
import type { Appointment } from "../types/appointment.type";
import { chipColorFor, statusLabel } from "../config/status-colors";
import { DepositReceivedSheet } from "./deposit-received-sheet";
import { RescheduleAppointmentSheet } from "./reschedule-appointment-sheet";
import { AppointmentActionsMenuSheet } from "./appointment-actions-menu-sheet";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

type Props = {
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

/**
 * A titled group of rows, separated by a rule rather than boxed.
 *
 * Cards stacked four deep turned the screen into a column of containers
 * competing with each other for edges. A hairline above each heading does
 * the same grouping with nothing drawn around the content — the detail is
 * read, not framed.
 */
function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

/**
 * A booking's full detail, as a screen rather than a sheet.
 *
 * It was a sheet that opened three more sheets — the actions menu, the
 * deposit form and the reschedule picker. Two stacked native Modals
 * freeze touch input on iOS, which the calendar worked around by closing
 * one before opening the other. A screen removes the stacking instead of
 * managing it, and the actions it launches can be ordinary sheets again.
 */
export function AppointmentDetailScreen({
  appointment,
  isLoading,
  isError,
}: Props) {
  const contentWidth = useContentWidth();
  const onClose = () => router.back();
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
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        <WashHeader title="Booking" onBack={onClose} />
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
      </SafeAreaView>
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
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="Booking"
          onBack={onClose}
          right={
            (canReschedule || canComplete || canNoShow) && (
              <Pressable
                onPress={() => setMoreMenuOpen(true)}
                hitSlop={8}
                style={styles.moreBtn}
                accessibilityRole="button"
                accessibilityLabel="More actions"
              >
                <Feather
                  name="more-horizontal"
                  size={20}
                  color={Colors.foreground}
                />
              </Pressable>
            )
          }
        />

      <KeyboardAwareScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
      {/* Who, when, and what state it is in — the three things a merchant
          opens this screen to check, before any detail. */}
      <View style={styles.hero}>
        <Text style={styles.title}>{appointment.guestName}</Text>
        <Text style={styles.subtitle}>
          {formatDateTime(appointment.startAt)}
        </Text>
        <View style={[styles.heroBadge, { backgroundColor: chip.bg }]}>
          <Text style={[styles.badgeText, { color: chip.text }]}>
            {isApprovalRequest
              ? "Awaiting approval"
              : statusLabel(appointment.status)}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        {/* Guarded, not just the row inside it: with party size gone this
            section holds one thing, so an unresolved service would leave a
            titled card with nothing in it. */}
        {!!service?.name && (
          <Section title="Booking">
            <Row
              label="Service"
              value={
                service.durationMinutes
                  ? `${service.name} · ${service.durationMinutes} min`
                  : service.name
              }
            />
          </Section>
        )}

        <Section title="Customer">
          <Row label="Email" value={appointment.guestEmail} />
          {appointment.guestPhone && (
            <Row label="Phone" value={appointment.guestPhone} />
          )}
        </Section>

        {/* Money in one place — the price, what is owed on it, and the
            order it produced. Split across the screen, a merchant had to
            assemble "have they paid?" from three separate rows. */}
        {(appointment.priceMinor !== null || !!appointment.depositMinor) && (
          <Section title="Payment">
            {appointment.priceMinor !== null && (
              <Row
                label="Price"
                value={fromMinor(appointment.priceMinor, appointment.currency)}
              />
            )}
            {!!appointment.depositMinor && (
              <Row
                label="Deposit"
                value={`${fromMinor(appointment.depositMinor, appointment.currency)} (${appointment.depositPercent}%) — ${appointment.paymentStatus === "succeeded" ? "Received" : appointment.paymentStatus === "reversed" ? "Reversed" : "Pending"}`}
              />
            )}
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
                onPress={() =>
                  router.push(`/orders/${appointment.orderId}` as any)
                }
                hitSlop={8}
              >
                <Text style={styles.linkBtnText}>View order</Text>
              </Pressable>
            )}
          </Section>
        )}

        {!!appointment.metadata?.addons?.length && (
          <Section title="Add-ons requested">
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
          </Section>
        )}

        {appointment.customerNote && (
          <Section title="Customer note">
            <Text style={styles.noteText}>{appointment.customerNote}</Text>
          </Section>
        )}

        {appointment.status === "cancelled" &&
          appointment.cancellationReason && (
            <Section title="Cancellation reason">
              <Text style={styles.noteText}>
                {appointment.cancellationReason}
              </Text>
            </Section>
          )}

        {canCancel && (
          <Section
            title={
              isApprovalRequest
                ? "Decline reason (optional)"
                : "Cancellation reason (optional)"
            }
          >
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
          </Section>
        )}

      {/* Actions live in the flow rather than pinned to the bottom: a
          sticky bar covered content on a short screen and implied the
          page ended above it. These read as the last thing on the page,
          after the detail they act on. */}
      <View style={styles.actions}>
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
      </View>
      </KeyboardAwareScrollView>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 16 },
  moreBtn: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  hero: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 20,
  },
  heroBadge: {
    marginTop: 2,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  section: {
    gap: 2,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  noteText: {
    fontSize: 14,
    color: Colors.foreground,
    lineHeight: 20,
    paddingVertical: 10,
  },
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
  // Hero-sized, not sheet-header-sized: the name is the heading of a
  // screen now rather than a line above a compressed list.
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: Colors.foreground,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    textAlign: "center",
  },
  body: { paddingHorizontal: 20, paddingBottom: 16 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    paddingVertical: 11,
  },
  rowLabel: { fontSize: 13, color: Colors.foregroundMuted },
  rowValue: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "right",
  },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 12, fontWeight: "600" },
  addonBox: { gap: 2 },
  addonRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    paddingVertical: 11,
  },
  addonName: { fontSize: 14, color: Colors.foreground },
  addonPrice: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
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
  // Inside the body, so it inherits that horizontal padding — the rule
  // above it matches the section dividers it follows.
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingTop: 20,
    marginTop: 16,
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
