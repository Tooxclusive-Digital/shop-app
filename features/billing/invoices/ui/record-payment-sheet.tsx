import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Ionicons } from "@expo/vector-icons";
import { useRecordInvoicePayment } from "../hooks/use-invoices";
import { Button } from "@/shared/ui/button";
import { FormError } from "@/shared/ui/form-error";
import { Colors } from "@/shared/constants/colors";
import { minorToMajor } from "../utils/invoice.utils";

const schema = z.object({
  method: z.enum(["bank_transfer", "cash", "card_manual", "other"]),
  amount: z.string().min(1),
  reference: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

const METHODS = [
  { label: "Bank Transfer", value: "bank_transfer" },
  { label: "Cash", value: "cash" },
  { label: "Card (Manual)", value: "card_manual" },
  { label: "Other", value: "other" },
];

type Props = {
  open: boolean;
  onClose: () => void;
  invoiceId: string;
  currency: string;
  defaultAmountMinor?: number;
};

export function RecordPaymentSheet({
  open,
  onClose,
  invoiceId,
  currency,
  defaultAmountMinor,
}: Props) {
  const recordPayment = useRecordInvoicePayment(invoiceId);
  const [error, setError] = useState<string | null>(null);

  const defaultAmount = defaultAmountMinor
    ? String(minorToMajor(defaultAmountMinor))
    : "";

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      method: "bank_transfer",
      amount: defaultAmount,
      reference: "",
    },
  });

  const handleClose = () => {
    reset();
    setError(null);
    onClose();
  };

  const onSubmit = async (values: FormValues) => {
    setError(null);
    try {
      await recordPayment(
        {
          amount: Number(values.amount),
          currency,
          method: values.method,
          reference: values.reference?.trim() || undefined,
        },
        setError,
        reset,
        handleClose,
      );
    } catch (e: any) {
      setError(e.message ?? "Failed to record payment");
    }
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <Pressable style={styles.backdrop} onPress={handleClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.sheet}
      >
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>Record Payment</Text>
          <Pressable onPress={handleClose} hitSlop={8}>
            <Ionicons name="close" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
          {/* Method */}
          <Text style={styles.label}>Payment Method</Text>
          <Controller
            control={control}
            name="method"
            render={({ field: { value, onChange } }) => (
              <View style={styles.methodGrid}>
                {METHODS.map((m) => (
                  <Pressable
                    key={m.value}
                    style={[
                      styles.methodChip,
                      value === m.value && styles.methodChipActive,
                    ]}
                    onPress={() => onChange(m.value)}
                  >
                    <Text
                      style={[
                        styles.methodText,
                        value === m.value && styles.methodTextActive,
                      ]}
                    >
                      {m.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          />

          {/* Amount */}
          <Text style={styles.label}>Amount ({currency})</Text>
          <Controller
            control={control}
            name="amount"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={[styles.input, errors.amount && styles.inputError]}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="decimal-pad"
                placeholder="e.g. 50000"
                placeholderTextColor={Colors.placeholder}
              />
            )}
          />
          {errors.amount && (
            <Text style={styles.fieldError}>Enter a valid amount</Text>
          )}

          {/* Reference */}
          <Text style={styles.label}>Reference (optional)</Text>
          <Controller
            control={control}
            name="reference"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={styles.input}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder="e.g. Transfer ref, POS ref"
                placeholderTextColor={Colors.placeholder}
                autoCapitalize="none"
              />
            )}
          />

          {error && <FormError message={error} />}

          <Button
            onPress={handleSubmit(onSubmit)}
            loading={isSubmitting}
            style={styles.submitBtn}
          >
            Record Payment
          </Button>

          <View style={{ height: 20 }} />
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
    maxHeight: "85%",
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
  body: { padding: 16 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 8,
    marginTop: 16,
  },
  methodGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  methodChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  methodChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  methodText: { fontSize: 13, fontWeight: "600", color: Colors.placeholder },
  methodTextActive: { color: Colors.card },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  inputError: { borderColor: Colors.error },
  fieldError: { fontSize: 12, color: Colors.error, marginTop: 4 },
  submitBtn: { marginTop: 20 },
});
