import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import {
  useRecordOrderPayment,
  type OrderPaymentMethod,
} from "../hooks/use-orders";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { SwitchRow } from "@/shared/ui/switch-row";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { useStoreCredit } from "@/features/customers/store-credit/use-store-credit";
import { overpayment } from "../lib/overpayment";
import { ReceivedIntoField } from "@/features/billing/payments/ui/received-into-field";

type PaymentMethod = OrderPaymentMethod;

const METHODS: { label: string; value: PaymentMethod }[] = [
  { label: "Bank Transfer", value: "bank_transfer" },
  { label: "Cash", value: "cash" },
  { label: "Card (POS machine)", value: "pos" },
  { label: "Card (manual)", value: "card_manual" },
  { label: "Other", value: "other" },
];

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  orderTotal: number;
  /** What counts toward the order: its payments, less anything since kept
   * as the customer's store credit. Major units. */
  alreadyPaid: number;
  currency?: string;
  /** The order's customer: their store credit can pay, and a payment for
   * more than is owed can be kept as their credit. */
  customerId?: string | null;
  /** The order's store, whose bank accounts "Received into" offers. */
  storeId?: string | null;
};

export function RecordPaymentSheet({
  open,
  onClose,
  orderId,
  orderTotal,
  alreadyPaid,
  currency = "NGN",
  customerId,
  storeId,
}: Props) {
  const remaining = Math.max(0, orderTotal - alreadyPaid);
  const { money } = useFormatMoney();

  const { mutate: record, isPending, reset } = useRecordOrderPayment();
  // Only while open: the customer's store credit, to pay with.
  const { data: credit } = useStoreCredit(open ? customerId : null);
  const creditMinor = credit?.balanceMinor ?? 0;
  const methods: { label: string; value: PaymentMethod }[] =
    creditMinor > 0
      ? [...METHODS, { label: "Store credit", value: "store_credit" }]
      : METHODS;

  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("bank_transfer");
  const [reference, setReference] = useState("");
  const [creditExtra, setCreditExtra] = useState(false);
  const [bankAccountId, setBankAccountId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const amt = parseFloat(amount.replace(/,/g, "")) || 0;
  const extra = overpayment(amt, remaining);

  const handleOpen = () => {
    setAmount(remaining > 0 ? remaining.toFixed(2) : "");
    setMethod("bank_transfer");
    setReference("");
    setCreditExtra(false);
    setError(null);
    reset();
  };

  const pickMethod = (m: PaymentMethod) => {
    setMethod(m);
    // Credit pays what it can: the balance, at most what's owed.
    if (m === "store_credit") {
      const owedMinor = Math.round(remaining * 100);
      setAmount((Math.min(creditMinor, owedMinor) / 100).toFixed(2));
    }
  };

  const handleSubmit = () => {
    if (!amt || amt <= 0) {
      setError("Enter a valid amount greater than 0");
      return;
    }
    if (method === "store_credit") {
      if (extra > 0) {
        setError("Store credit can't pay more than is owed.");
        return;
      }
      if (Math.round(amt * 100) > creditMinor) {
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
    setError(null);
    record(
      {
        orderId,
        amount: amt,
        method,
        reference: reference || undefined,
        creditExtra: extra > 0 ? true : undefined,
        bankAccountId,
      },
      {
        onSuccess: () => {
          onClose();
        },
        onError: (e: any) => {
          setError(getApiErrorMessage(e) ?? "Could not record payment — please try again.");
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
      showHandle={true}
      sheetStyle={{ maxHeight: "80%" }}
    >
<View style={styles.header}>
          <Text style={styles.title}>Record Payment</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color={Colors.foregroundMuted} />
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
            {methods.map((m) => (
              <Pressable
                key={m.value}
                style={[
                  styles.methodChip,
                  method === m.value && styles.methodChipActive,
                ]}
                onPress={() => pickMethod(m.value)}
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
                hint={`That's ${money(extra, currency)} more than is owed. The payment is recorded at the full ${money(amt, currency)}.`}
                value={creditExtra}
                onValueChange={setCreditExtra}
                last
              />
            ) : (
              <Text style={styles.overNote}>
                That&apos;s {money(extra, currency)} more than is owed. Add a
                customer to this order to keep the extra as their store credit.
              </Text>
            ))}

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
      </SheetModal>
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
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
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
  balanceValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },

  label: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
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
  creditNote: { fontSize: 13, color: Colors.foregroundMuted, marginTop: -4 },
  overNote: { fontSize: 13, lineHeight: 18, color: Colors.error },

  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: Colors.error },
});
