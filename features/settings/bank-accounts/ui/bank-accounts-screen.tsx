import { useCallback, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  RefreshControl,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { EmptyState } from "@/shared/ui/empty-state";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { useContentWidth } from "@/shared/ui/content-container";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { usePaymentMethodPermissions } from "@/features/billing/hooks/use-payment-method-permissions";
import {
  useListBankAccounts,
  useDeleteBankAccount,
  type BankAccount,
} from "../hooks/use-bank-accounts";
import ClumsyIllustration from "@/assets/illustrations/clumsy.svg";

function maskAccountNumber(value: string) {
  if (!value) return "";
  return value.length <= 4 ? value : `••••${value.slice(-4)}`;
}

function AccountRow({
  account,
  onEdit,
  onDelete,
}: {
  account: BankAccount;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const uses: string[] = [];
  if (account.usableForInvoice) uses.push("Invoices");
  if (account.usableForCheckout) uses.push("Checkout");
  if (account.isPayoutAccount) uses.push("Payouts");

  return (
    <Pressable style={styles.row} onPress={onEdit} disabled={!onEdit}>
      <View style={styles.rowMain}>
        <Text style={styles.rowLabel} numberOfLines={1}>
          {account.label}
        </Text>
        <Text style={styles.rowName} numberOfLines={1}>
          {account.accountName}
        </Text>
        <Text style={styles.rowAccount} numberOfLines={1}>
          {maskAccountNumber(account.accountNumber)} · {account.bankName}
        </Text>

        <View style={styles.badges}>
          {/* Not shown as a warning when absent: verification is NGN-only,
              so a non-Nigerian account is permanently unverified and that's
              correct rather than a problem to fix. */}
          {!!account.verifiedAt && (
            <View style={[styles.badge, styles.badgeVerified]}>
              <Feather name="check" size={10} color="#15803d" />
              <Text style={styles.badgeVerifiedText}>Verified</Text>
            </View>
          )}
          {uses.map((u) => (
            <View key={u} style={styles.badge}>
              <Text style={styles.badgeText}>{u}</Text>
            </View>
          ))}
        </View>
      </View>

      {onDelete && (
        <Pressable onPress={onDelete} hitSlop={10} style={styles.deleteBtn}>
          <Feather name="trash-2" size={16} color={Colors.error} />
        </Pressable>
      )}
    </Pressable>
  );
}

export function BankAccountsScreen() {
  const contentWidth = useContentWidth();
  const { permissions } = useAuthPermissions();
  const { canWrite } = usePaymentMethodPermissions(permissions);

  const { data: accounts = [], isLoading, refetch } = useListBankAccounts();
  const deleteMut = useDeleteBankAccount();

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleDelete = (account: BankAccount) => {
    Alert.alert(
      `Remove ${account.label}?`,
      "Invoices already issued keep the details they were sent with. This only affects new ones.",
      [
        { text: "Go back", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteMut.mutateAsync(account.id);
            } catch (e: any) {
              Alert.alert(
                "Couldn't remove it",
                e?.response?.data?.message ??
                  "Something went wrong. Please try again.",
              );
            }
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="Bank Accounts"
          onBack={() => router.back()}
          right={
            canWrite ? (
              <Pressable
                style={styles.headerAddBtn}
                onPress={() =>
                  router.push("/(screens)/bank-accounts/new" as never)
                }
              >
                <Feather name="plus" size={20} color="#fff" />
              </Pressable>
            ) : undefined
          }
        />

        {isLoading ? (
          <SkeletonList
            count={3}
            RowComponent={() => <SkeletonListRow lines={3} />}
          />
        ) : accounts.length === 0 ? (
          <EmptyState
            title="No bank accounts yet"
            description="Add the account customers should pay into. It'll be available on invoices, at checkout, and in booking deposit emails."
            illustration={ClumsyIllustration}
            primaryAction={
              canWrite
                ? {
                    label: "Add account",
                    onPress: () =>
                      router.push("/(screens)/bank-accounts/new" as never),
                  }
                : undefined
            }
          />
        ) : (
          <FlatList
            data={accounts}
            keyExtractor={(a) => a.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <RowCard>
                <AccountRow
                  account={item}
                  onEdit={
                    canWrite
                      ? () =>
                          router.push(`/(screens)/bank-accounts/${item.id}` as never)
                      : undefined
                  }
                  // The payout account can't be removed: deleting it would
                  // leave a Paystack subaccount pointing at details we no
                  // longer hold, and cards would fail with no explanation.
                  onDelete={
                    canWrite && !item.isPayoutAccount
                      ? () => handleDelete(item)
                      : undefined
                  }
                />
              </RowCard>
            )}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Colors.primary}
              />
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  headerAddBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: { padding: 16, gap: 10 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  rowMain: { flex: 1, gap: 2 },
  rowLabel: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  rowName: { fontSize: 13, color: Colors.foreground },
  rowAccount: { fontSize: 12, color: Colors.foregroundMuted },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.muted,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: { fontSize: 10, color: Colors.foregroundMuted },
  badgeVerified: { backgroundColor: "#dcfce7" },
  badgeVerifiedText: { fontSize: 10, color: "#15803d", fontWeight: "600" },
  deleteBtn: { padding: 4 },
});
