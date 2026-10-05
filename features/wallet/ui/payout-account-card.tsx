import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { WalletPayoutAccount } from "../types/wallet.type";
import { WalletSection } from "./wallet-parts";

/**
 * The account Paystack and SalesCenta both pay into. Read-only here, as on
 * admin: it's the company's payout account, changed with the other bank
 * accounts in Settings, so a payout can't be redirected from the Wallet.
 */
export function PayoutAccountCard({
  account,
  loading,
}: {
  /** null: no payout account. undefined: not loaded (yet). */
  account: WalletPayoutAccount | null | undefined;
  loading: boolean;
}) {
  // Not knowing isn't the same as not having one: only warn on null.
  const problem =
    account === undefined
      ? null
      : !account
        ? "No payout account yet. Add one in Settings → Bank Accounts so you can be paid."
        : !account.canReceivePayouts
          ? "This account has no bank code, so payouts can't reach it. Update it in Settings → Bank Accounts."
          : null;

  return (
    <WalletSection title="Payout account">
      {account === undefined ? (
        <View style={[styles.row, styles.divider]}>
          <Text style={styles.muted}>
            {loading ? "Loading…" : "Couldn't load your payout account."}
          </Text>
        </View>
      ) : account ? (
        <>
          <Line label="Bank" value={account.bankName} />
          <Line label="Account number" value={account.accountNumber} />
          <Line label="Account name" value={account.accountName} />
        </>
      ) : null}

      {problem ? (
        <View style={[styles.row, styles.divider, styles.problem]}>
          <Feather name="alert-circle" size={15} color={Colors.warning} />
          <Text style={styles.problemText}>{problem}</Text>
        </View>
      ) : null}
    </WalletSection>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={[styles.row, styles.divider]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
    backgroundColor: Colors.card,
  },
  divider: { borderTopWidth: 1, borderTopColor: Colors.borderFaint },
  label: { fontSize: 14, color: Colors.foregroundMuted },
  value: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
  muted: { fontSize: 13, color: Colors.placeholder },
  problem: { alignItems: "flex-start", justifyContent: "flex-start" },
  problemText: { flex: 1, fontSize: 13, color: Colors.warning, lineHeight: 18 },
});
