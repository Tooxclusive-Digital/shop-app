import { useEffect } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import {
  useListBankAccounts,
  type BankAccount,
} from "@/features/settings/bank-accounts/hooks/use-bank-accounts";

const CARD = new Set(["pos", "card_manual"]);
const TRANSFER = new Set(["bank_transfer"]);
/** Methods whose money lands in one of the merchant's bank accounts. Cash,
 * store credit and online payments don't. */
const BANKED = new Set([...CARD, ...TRANSFER, "other"]);

/**
 * The account the server would pick if none is sent: card to the account
 * marked for card payments, transfer to the checkout account.
 */
function defaultAccount(accounts: BankAccount[], method: string) {
  const role = CARD.has(method)
    ? (a: BankAccount) => !!a.defaultForCard
    : TRANSFER.has(method)
      ? (a: BankAccount) => a.usableForCheckout
      : null;
  if (!role) return null;
  return (
    accounts
      .filter(role)
      .sort(
        (a, b) =>
          a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt),
      )[0] ?? null
  );
}

/**
 * "Received into": which of the store's bank accounts a payment went into,
 * as admin's ReceivedIntoField (#249/#250).
 *
 * Filled with the default for the method each time the method changes, so
 * staff only touch it when the money went somewhere unusual, such as a
 * customer who transferred to a second bank. Hidden for methods that never
 * reach a bank, and for stores with no accounts.
 */
export function ReceivedIntoField({
  open,
  storeId,
  method,
  value,
  onChange,
}: {
  /** Whether the form is showing; accounts load only then. */
  open: boolean;
  storeId?: string | null;
  method: string;
  value: string | null;
  onChange: (bankAccountId: string | null) => void;
}) {
  const banked = BANKED.has(method);
  // The store's own accounts. Without a store there's nothing to offer:
  // the unscoped list would be every store's.
  const { data: accounts = [] } = useListBankAccounts({
    storeId,
    enabled: open && banked && !!storeId,
  });
  const usable = storeId ? accounts : [];
  const fallback = banked ? (defaultAccount(usable, method)?.id ?? null) : null;

  useEffect(() => {
    if (open) onChange(fallback);
    // onChange is a state setter from the parent; re-running on its
    // identity would undo a pick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, method, fallback]);

  if (!banked || usable.length === 0) return null;

  const noCardAccount = CARD.has(method) && !fallback;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Received into</Text>
      <View style={styles.list}>
        {usable.map((a, i) => {
          const selected = value === a.id;
          return (
            <Pressable
              key={a.id}
              onPress={() => onChange(a.id)}
              style={({ pressed }) => [
                styles.row,
                i > 0 && styles.rowDivider,
                pressed && styles.pressed,
              ]}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              <View style={styles.rowText}>
                <Text style={styles.rowLabel} numberOfLines={1}>
                  {a.label}
                </Text>
                <Text style={styles.rowHint} numberOfLines={1}>
                  {a.bankName} ••••{a.accountNumber.slice(-4)}
                </Text>
              </View>
              {selected ? (
                <Feather name="check" size={18} color={Colors.primary} />
              ) : null}
            </Pressable>
          );
        })}
      </View>
      {noCardAccount ? (
        <Text style={styles.note}>
          Turn on Card payments for an account in Settings → Bank accounts to
          fill this in for card payments.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  label: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  list: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: Colors.background,
  },
  rowDivider: { borderTopWidth: 1, borderTopColor: Colors.border },
  pressed: { opacity: 0.6 },
  rowText: { flex: 1, gap: 2 },
  rowLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  rowHint: { fontSize: 12, color: Colors.foregroundMuted },
  note: { fontSize: 12, lineHeight: 17, color: Colors.foregroundMuted },
});
