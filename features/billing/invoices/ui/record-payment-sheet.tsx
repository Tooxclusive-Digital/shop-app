import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
} from "react-native";
import { useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Feather } from "@expo/vector-icons";
import { useRecordInvoicePayment } from "../hooks/use-invoices";
import { Button } from "@/shared/ui/button";
import { FormError } from "@/shared/ui/form-error";
import { Colors } from "@/shared/constants/colors";
import { minorToMajor } from "../utils/invoice.utils";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { SwitchRow } from "@/shared/ui/switch-row";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { useStoreCredit } from "@/features/customers/store-credit/use-store-credit";
import { overpayment } from "@/features/orders/lib/overpayment";
import { ReceivedIntoField } from "@/features/billing/payments/ui/received-into-field";

const schema = z.object({
  method: z.enum([
    "bank_transfer",
    "cash",
    "pos",
    "card_manual",
    "other",
    "store_credit",
  ]),
  amount: z.string().min(1),
  reference: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

const METHODS = [
  { label: "Bank Transfer", value: "bank_transfer" },
  { label: "Cash", value: "cash" },
  { label: "Card (POS machine)", value: "pos" },
  { label: "Card (manual)", value: "card_manual" },
  { label: "Other", value: "other" },
];

type Props = {
  open: boolean;
  onClose: () => void;
  invoiceId: string;
  currency: string;
  /** What's still owed, in kobo. */
  defaultAmountMinor?: number;
  /** The invoice's customer: their store credit can pay, and a payment for
   * more than is owed can be kept as their credit. */
  customerId?: string | null;
  /** The invoice's store, whose bank accounts "Received into" offers. */
  storeId?: string | null;
};

export function RecordPaymentSheet({
  open,
  onClose,
  invoiceId,
  currency,
  defaultAmountMinor,
  customerId,
  storeId,
}: Props) {
  const recordPayment = useRecordInvoicePayment(invoiceId);
  const [error, setError] = useState<string | null>(null);
  const [creditExtra, setCreditExtra] = useState(false);
  const [bankAccountId, setBankAccountId] = useState<string | null>(null);
  const { money } = useFormatMoney();
  // Only while open: the customer's store credit, to pay with.
  const { data: credit } = useStoreCredit(open ? customerId : null);
  const creditMinor = credit?.balanceMinor ?? 0;
  const methods =
    creditMinor > 0
      ? [...METHODS, { label: "Store credit", value: "store_credit" }]
      : METHODS;

  const defaultAmount = defaultAmountMinor
    ? String(minorToMajor(defaultAmountMinor))
    : "";

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      method: "bank_transfer",
      amount: defaultAmount,
      reference: "",
    },
  });

  const method = useWatch({ control, name: "method" });
  const amountText = useWatch({ control, name: "amount" });
  const amount = Number(String(amountText ?? "").replace(/,/g, "")) || 0;
  const owed =
    typeof defaultAmountMinor === "number" ? defaultAmountMinor / 100 : null;
  const extra = owed === null ? 0 : overpayment(amount, owed);

  const handleClose = () => {
    reset();
    setError(null);
    setCreditExtra(false);
    onClose();
  };

  const onSubmit = async (values: FormValues) => {
    setError(null);
    if (values.method === "store_credit") {
      if (extra > 0) {
        setError("Store credit can't pay more than is owed.");
        return;
      }
      if (Math.round(amount * 100) > creditMinor) {
        setError(`There's only ${money(creditMinor / 100, currency)} store credit.`);
        return;
      }
    } else if (extra > 0 && !creditExtra) {
      setError(
        customerId
          ? "That's more than is owed. Keep the extra as store credit, or lower the amount."
          : "That's more than is owed.",
      );
      return;
    }
    try {
      await recordPayment(
        {
          amount: Number(values.amount),
          currency,
          method: values.method,
          reference: values.reference?.trim() || undefined,
          creditExtra: extra > 0 ? true : undefined,
          bankAccountId: bankAccountId ?? undefined,
        },
        setError,
        reset,
        handleClose,
      );
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not record payment — please try again.");
    }
  };

  return (
    <SheetModal
      visible={open}
      onClose={handleClose}
      keyboardAvoiding
      padded={false}
      showHandle={true}
      sheetStyle={{ maxHeight: "85%" }}
    >
<View style={styles.header}>
          <Text style={styles.title}>Record Payment</Text>
          <Pressable onPress={handleClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.placeholder} />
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
                {methods.map((m) => (
                  <Pressable
                    key={m.value}
                    style={[
                      styles.methodChip,
                      value === m.value && styles.methodChipActive,
                    ]}
                    onPress={() => {
                      onChange(m.value);
                      // Credit pays what it can: the balance, at most
                      // what's owed.
                      if (m.value === "store_credit") {
                        const owedMinor = defaultAmountMinor ?? creditMinor;
                        setValue(
                          "amount",
                          String(Math.min(creditMinor, owedMinor) / 100),
                        );
                      }
                    }}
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
          {!!errors.amount && (
            <Text style={styles.fieldError}>Enter a valid amount</Text>
          )}
          {creditMinor > 0 && (
            <Text style={styles.creditNote}>
              {money(creditMinor / 100, currency)} store credit available
            </Text>
          )}

          <ReceivedIntoField
            open={open}
            storeId={storeId}
            method={method}
            value={bankAccountId}
            onChange={setBankAccountId}
          />
          {extra > 0 &&
            method !== "store_credit" &&
            (customerId ? (
              <SwitchRow
                label={`Keep ${money(extra, currency)} as store credit`}
                hint={`That's ${money(extra, currency)} more than is owed. The payment is recorded at the full ${money(amount, currency)}.`}
                value={creditExtra}
                onValueChange={setCreditExtra}
                last
              />
            ) : (
              <Text style={styles.overNote}>
                That&apos;s {money(extra, currency)} more than is owed.
              </Text>
            ))}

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
      </SheetModal>
  );
}

const styles = StyleSheet.create({
  creditNote: { fontSize: 13, color: Colors.foregroundMuted, marginTop: 6 },
  overNote: { fontSize: 13, lineHeight: 18, color: Colors.error, marginTop: 6 },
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
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 16 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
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
