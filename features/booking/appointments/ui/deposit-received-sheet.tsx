import { View, Text, Pressable, StyleSheet, TextInput, ScrollView } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { useUpdateAppointmentPaymentStatus } from "../hooks/use-appointments";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type DepositMethod = "bank_transfer" | "cash" | "card_manual" | "other";

const DEPOSIT_METHODS: { label: string; value: DepositMethod }[] = [
  { label: "Bank Transfer", value: "bank_transfer" },
  { label: "Cash", value: "cash" },
  { label: "Card", value: "card_manual" },
  { label: "Other", value: "other" },
];

type Props = {
  open: boolean;
  onClose: () => void;
  appointmentId: string;
  guestName: string;
  depositMinor: number;
  currency: string;
};

// Mirrors admin's deposit-confirmation dialog (appointment-detail-sheet.tsx)
// — same fields (method + optional reference), same endpoint. Built as a
// nested SheetModal rather than inline in AppointmentDetailSheet, matching
// how record-payment-sheet.tsx is its own component for the same reason
// (its own local form state, opened from a parent screen).
export function DepositReceivedSheet({
  open,
  onClose,
  appointmentId,
  guestName,
  depositMinor,
  currency,
}: Props) {
  const { fromMinor } = useFormatMoney();
  const [method, setMethod] = useState<DepositMethod>("bank_transfer");
  const [reference, setReference] = useState("");
  const [error, setError] = useState<string | null>(null);
  const updatePaymentStatus = useUpdateAppointmentPaymentStatus(appointmentId);

  const handleOpen = () => {
    setMethod("bank_transfer");
    setReference("");
    setError(null);
  };

  const handleSubmit = () => {
    setError(null);
    updatePaymentStatus.mutate(
      {
        paymentStatus: "succeeded",
        method,
        reference: reference.trim() || undefined,
      },
      {
        onSuccess: () => onClose(),
        onError: (e: any) => {
          setError(
            getApiErrorMessage(e) ??
              "Could not record the deposit — please try again.",
          );
        },
      },
    );
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      onShow={handleOpen}
      keyboardAvoiding
      padded={false}
      showHandle
      sheetStyle={{ maxHeight: "80%" }}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Mark deposit as received</Text>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.foregroundMuted} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.description}>
          Confirm that {fromMinor(depositMinor, currency)} has been received
          from {guestName}. This creates an order for the booking and records
          the payment against it.
        </Text>

        <Text style={styles.label}>Payment method</Text>
        <View style={styles.methodGrid}>
          {DEPOSIT_METHODS.map((m) => (
            <Pressable
              key={m.value}
              style={[
                styles.methodChip,
                method === m.value && styles.methodChipActive,
              ]}
              onPress={() => setMethod(m.value)}
            >
              <Text
                style={[
                  styles.methodText,
                  method === m.value && styles.methodTextActive,
                ]}
              >
                {m.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>
          Reference <Text style={styles.optional}>(optional)</Text>
        </Text>
        <TextInput
          style={styles.input}
          value={reference}
          onChangeText={setReference}
          placeholder="e.g. transfer reference"
          placeholderTextColor={Colors.placeholder}
          autoCapitalize="none"
        />

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Button onPress={handleSubmit} loading={updatePaymentStatus.isPending}>
          Yes, mark received
        </Button>
      </ScrollView>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 20, gap: 12 },
  description: { fontSize: 13, color: Colors.foregroundMuted, lineHeight: 19 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  optional: { fontWeight: "400", textTransform: "none", letterSpacing: 0 },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 16,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  methodGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  methodChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
  },
  methodChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  methodText: { fontSize: 13, fontWeight: "600", color: Colors.placeholder },
  methodTextActive: { color: "#fff" },
  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: Colors.error },
});
