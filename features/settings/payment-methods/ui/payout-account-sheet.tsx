import { View, Text, Pressable, FlatList, StyleSheet, Alert } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";

import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";
import {
  useListBankAccounts,
  useSetPayoutAccount,
  type BankAccount,
} from "@/features/settings/bank-accounts/hooks/use-bank-accounts";

/**
 * Why an account can't receive Paystack payouts, or null if it can.
 *
 * Paystack settles to a subaccount, which needs a bank code it could
 * verify — so this is Nigeria-only. An account that can't be chosen is still
 * listed, disabled, because a merchant looking for one they added needs to
 * see why it isn't selectable rather than assume it vanished.
 */
function payoutBlockedReason(account: BankAccount): string | null {
  if (account.verifiedAt) return null;
  if (account.currency && account.currency !== "NGN") {
    return `Paystack can't verify ${account.currency} accounts`;
  }
  return "Not verified — open it and re-save to verify";
}

export function PayoutAccountSheet({
  open,
  onClose,
  currentAccountId,
}: {
  open: boolean;
  onClose: () => void;
  currentAccountId: string | null;
}) {
  const { data: accounts = [], isLoading } = useListBankAccounts();
  const setPayout = useSetPayoutAccount();

  const handleSelect = async (account: BankAccount) => {
    try {
      await setPayout.mutateAsync(account.id);
      onClose();
    } catch (e: any) {
      Alert.alert(
        "Couldn't set that account",
        e?.response?.data?.message ??
          "Something went wrong. Please try again.",
      );
    }
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      padded={false}
      sheetStyle={{ maxHeight: "80%" }}
    >
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Where should Paystack pay you?</Text>
          <Text style={styles.subtitle}>
            Your share of each sale is paid straight into this account.
          </Text>
        </View>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.placeholder} />
        </Pressable>
      </View>

      {isLoading ? (
        <Text style={styles.empty}>Loading accounts…</Text>
      ) : accounts.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.empty}>
            Add a bank account first, then choose it here.
          </Text>
          <Pressable
            onPress={() => {
              onClose();
              router.push("/(screens)/bank-accounts/new" as never);
            }}
          >
            <Text style={styles.link}>Add bank account</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={accounts}
          keyExtractor={(a) => a.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const blocked = payoutBlockedReason(item);
            const selected = item.id === currentAccountId;

            return (
              <Pressable
                style={[
                  styles.row,
                  selected && styles.rowSelected,
                  !!blocked && styles.rowBlocked,
                ]}
                disabled={!!blocked || setPayout.isPending}
                onPress={() => handleSelect(item)}
              >
                <Feather
                  name="check"
                  size={18}
                  color={selected ? Colors.primary : "transparent"}
                />
                <View style={styles.rowMain}>
                  <Text style={styles.rowLabel} numberOfLines={1}>
                    {item.label}
                  </Text>
                  <Text style={styles.rowDetail} numberOfLines={1}>
                    {item.bankName} · ••••{item.accountNumber.slice(-4)}
                  </Text>
                  {blocked && (
                    <Text style={styles.rowBlockedText}>{blocked}</Text>
                  )}
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 12,
  },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  subtitle: {
    marginTop: 2,
    fontSize: 13,
    color: Colors.foregroundMuted,
    lineHeight: 18,
  },
  listContent: { paddingHorizontal: 20, paddingBottom: 24, gap: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 12,
  },
  rowSelected: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  rowBlocked: { opacity: 0.55 },
  rowMain: { flex: 1, gap: 2 },
  rowLabel: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  rowDetail: { fontSize: 12, color: Colors.foregroundMuted },
  rowBlockedText: { fontSize: 11, color: Colors.foregroundMuted },
  emptyWrap: { paddingHorizontal: 20, paddingBottom: 32, gap: 10 },
  empty: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    fontSize: 14,
    color: Colors.foregroundMuted,
  },
  link: {
    paddingHorizontal: 20,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.primary,
  },
});
