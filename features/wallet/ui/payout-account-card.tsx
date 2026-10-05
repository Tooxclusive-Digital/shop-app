import { View, Text, StyleSheet } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { WalletPayoutAccount } from "../types/wallet.type";

/**
 * The account Paystack and SalesCenta both pay into, at the top of the
 * Wallet. Read-only, as on admin: it's the company's payout account,
 * changed with the other bank accounts in Settings, so a payout can't be
 * redirected from here. Tinted like the app's other balance cards; amber
 * when payouts can't reach it.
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
    <View style={[styles.card, problem ? styles.cardProblem : null]}>
      <View style={styles.top}>
        <View style={styles.iconTile}>
          <MaterialCommunityIcons
            name="bank-outline"
            size={20}
            color={problem ? Colors.warning : Colors.primary}
          />
        </View>
        <View style={styles.info}>
          <Text style={styles.kicker}>Paid into</Text>
          {account ? (
            <>
              <Text style={styles.bank} numberOfLines={1}>
                {account.bankName}
              </Text>
              <Text style={styles.number}>{account.accountNumber}</Text>
              <Text style={styles.name} numberOfLines={1}>
                {account.accountName}
              </Text>
            </>
          ) : (
            <Text style={styles.muted}>
              {account === null
                ? "No payout account"
                : loading
                  ? "Loading…"
                  : "Couldn't load your payout account."}
            </Text>
          )}
        </View>
      </View>

      {problem ? (
        <View style={styles.problemRow}>
          <Feather name="alert-circle" size={14} color={Colors.warning} />
          <Text style={styles.problemText}>{problem}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    padding: 14,
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.primaryMuted,
    backgroundColor: Colors.primaryLight,
  },
  cardProblem: { borderColor: "#fde68a", backgroundColor: Colors.warningLight },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  info: { flex: 1, gap: 1 },
  kicker: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  bank: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  number: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.foreground,
    letterSpacing: 0.6,
    fontVariant: ["tabular-nums"],
  },
  name: { fontSize: 13, color: Colors.foregroundMuted },
  muted: { marginTop: 2, fontSize: 13, color: Colors.foregroundMuted },
  problemRow: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  problemText: { flex: 1, fontSize: 12, color: Colors.warning, lineHeight: 17 },
});
