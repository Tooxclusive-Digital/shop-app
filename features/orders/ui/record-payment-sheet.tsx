import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { useRecordOrderPayment } from "../hooks/use-orders";

type PaymentMethod = "bank_transfer" | "cash" | "card_manual" | "other";

const METHODS: { label: string; value: PaymentMethod }[] = [
  { label: "Bank Transfer", value: "bank_transfer" },
  { label: "Cash", value: "cash" },
  { label: "Card", value: "card_manual" },
  { label: "Other", value: "other" },
];

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  orderTotal: number;
  alreadyPaid: number;
  currency?: string;
};

export function RecordPaymentSheet({
  open,
  onClose,
  orderId,
  orderTotal,
  alreadyPaid,
  currency = "NGN",
}: Props) {
  const remaining = Math.max(0, orderTotal - alreadyPaid);

  const { mutate: record, isPending, reset } = useRecordOrderPayment();

  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("bank_transfer");
  const [reference, setReference] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleOpen = () => {
    setAmount(remaining > 0 ? remaining.toFixed(2) : "");
    setMethod("bank_transfer");
    setReference("");
    setError(null);
    reset();
  };

  const handleSubmit = () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) {
      setError("Enter a valid amount greater than 0");
      return;
    }
    setError(null);
    record(
      { orderId, amount: amt, method, reference: reference || undefined },
      {
        onSuccess: () => {
          onClose();
        },
        onError: (e: any) => {
          setError(e.message ?? "Failed to record payment");
        },
      },
    );
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onShow={handleOpen}
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.sheet}
      >
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>Record Payment</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={22} color={Colors.foregroundMuted} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
        >
          {remaining > 0 && (
            <View style={styles.balanceRow}>
              <Text style={styles.balanceLabel}>Remaining balance</Text>
              <Text style={styles.balanceValue}>
                {remaining.toLocaleString()} {currency}
              </Text>
            </View>
          )}

          <Text style={styles.label}>Amount ({currency})</Text>
          <TextInput
            style={styles.input}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={Colors.placeholder}
          />

          <Text style={styles.label}>Payment method</Text>
          <View style={styles.methodGrid}>
            {METHODS.map((m) => (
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
            Reference{" "}
            <Text style={styles.optional}>(optional)</Text>
          </Text>
          <TextInput
            style={styles.input}
            value={reference}
            onChangeText={setReference}
            placeholder="e.g. bank teller ref, receipt no."
            placeholderTextColor={Colors.placeholder}
            autoCapitalize="none"
          />

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button onPress={handleSubmit} loading={isPending}>
            Record Payment
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 36,
    maxHeight: "80%",
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  title: { fontSize: 17, fontWeight: "700", color: Colors.foreground },
  body: { padding: 20, gap: 12 },

  balanceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: Colors.muted,
    borderRadius: 12,
    padding: 14,
  },
  balanceLabel: { fontSize: 13, color: Colors.placeholder },
  balanceValue: { fontSize: 14, fontWeight: "700", color: Colors.foreground },

  label: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  optional: {
    fontWeight: "400",
    textTransform: "none",
    letterSpacing: 0,
  },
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

  methodGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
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
