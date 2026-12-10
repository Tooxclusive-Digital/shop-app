import { useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { router } from "expo-router";
import { format } from "date-fns";
import { Colors } from "@/shared/constants/colors";
import { FormScreen, TextField } from "@/shared/ui/form-screen";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { SwitchRow } from "@/shared/ui/switch-row";
import { KeyValueRow } from "@/shared/ui/key-value-row";
import { OptionSheet } from "@/shared/ui/option-sheet";
import { DateField } from "@/shared/ui/date-field";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { ReceivedIntoField } from "@/features/billing/payments/ui/received-into-field";
import {
  useAdjustStoreCredit,
  useStoreCredit,
  type MoneyReceivedMethod,
} from "./use-store-credit";

const METHODS: { label: string; value: MoneyReceivedMethod }[] = [
  { label: "Bank transfer", value: "bank_transfer" },
  { label: "Cash", value: "cash" },
  { label: "Card (POS machine)", value: "pos" },
  { label: "Card (manual)", value: "card_manual" },
  { label: "Other", value: "other" },
];

const today = () => format(new Date(), "yyyy-MM-dd");

/**
 * Adds or takes away store credit by hand, with a reason (owners and
 * managers, as the admin's Adjust credit). "The customer paid this money"
 * also records the payment, so it shows in the cash reports as well as on
 * their balance: for an overpayment or a dropped item from before store
 * credit existed, or a deposit towards a future order.
 */
export function AdjustStoreCreditScreen({
  customerId,
}: {
  customerId: string;
}) {
  const { fromMinor } = useFormatMoney();
  const { data: credit, isLoading } = useStoreCredit(customerId);
  const adjust = useAdjustStoreCredit(customerId);
  const balanceMinor = credit?.balanceMinor ?? 0;
  const currency = credit?.currency;

  const [direction, setDirection] = useState<"add" | "remove">("add");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [paid, setPaid] = useState(false);
  const [method, setMethod] = useState<MoneyReceivedMethod>("bank_transfer");
  const [methodOpen, setMethodOpen] = useState(false);
  const [receivedOn, setReceivedOn] = useState(today());
  const [reference, setReference] = useState("");
  const [bankAccountId, setBankAccountId] = useState<string | null>(null);
  // Credit is per store: the money went into this store's account.
  const { activeStoreId } = useStoreScope();
  const [error, setError] = useState<string | null>(null);

  const adding = direction === "add";

  const submit = () => {
    const value = Number(amount.replace(/,/g, ""));
    if (!(value > 0)) return setError("Enter an amount more than 0.");
    if (!reason.trim()) return setError("Give a reason.");
    if (!adding && Math.round(value * 100) > balanceMinor) {
      return setError(
        `There's only ${fromMinor(balanceMinor, currency)} to take away.`,
      );
    }
    setError(null);
    adjust.mutate(
      {
        direction,
        amount: value,
        reason: reason.trim(),
        moneyReceived:
          adding && paid
            ? {
                method,
                reference: reference.trim() || undefined,
                bankAccountId: bankAccountId ?? undefined,
                receivedAt: receivedOn
                  ? new Date(`${receivedOn}T12:00:00`).toISOString()
                  : undefined,
              }
            : undefined,
      },
      {
        onSuccess: () => router.back(),
        onError: (err) => setError((err as Error).message),
      },
    );
  };

  return (
    <FormScreen
      title="Adjust store credit"
      submitLabel={adding ? "Add credit" : "Take away credit"}
      onSubmit={submit}
      submitting={adjust.isPending}
      error={error}
      loading={isLoading}
    >
      <Text style={styles.balance}>
        Balance now: {fromMinor(balanceMinor, currency)}
      </Text>

      <SegmentedTabs
        variant="segmented"
        tabs={[
          { label: "Add credit", value: "add" },
          { label: "Take away", value: "remove" },
        ]}
        value={direction}
        onChange={setDirection}
      />

      <TextField
        label="Amount"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="0.00"
      />

      <TextField
        label="Reason"
        value={reason}
        onChangeText={setReason}
        multiline
        placeholder={
          adding
            ? "e.g. Dropped the side table from order SO-1042"
            : "e.g. Added twice by mistake"
        }
      />

      {adding && (
        <View>
          <SwitchRow
            label="The customer paid this money"
            hint="Records the payment too, so it shows in your cash reports. Leave it off for goodwill or a correction."
            value={paid}
            onValueChange={setPaid}
            last={!paid}
          />
          {paid && (
            <>
              <KeyValueRow
                label="Paid by"
                value={METHODS.find((m) => m.value === method)?.label ?? ""}
                onPress={() => setMethodOpen(true)}
              />
              <View style={styles.dateField}>
                <Text style={styles.label}>Received on</Text>
                <DateField
                  value={receivedOn}
                  onChange={setReceivedOn}
                  maximumDate={new Date()}
                />
              </View>
              <TextField
                label="Reference (optional)"
                value={reference}
                onChangeText={setReference}
                autoCapitalize="none"
              />
              <ReceivedIntoField
                open={paid}
                storeId={activeStoreId}
                method={method}
                value={bankAccountId}
                onChange={setBankAccountId}
              />
            </>
          )}
        </View>
      )}

      <OptionSheet
        open={methodOpen}
        title="Paid by"
        options={METHODS}
        value={method}
        onSelect={(m) => {
          setMethod(m);
          setMethodOpen(false);
        }}
        onClose={() => setMethodOpen(false)}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  balance: { fontSize: 14, color: Colors.foregroundMuted },
  dateField: { gap: 8, paddingVertical: 12 },
  label: { fontSize: 13, fontWeight: "500", color: Colors.foregroundMuted },
});
