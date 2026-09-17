import { useState } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { useListBankAccounts, type BankAccount } from "@/features/settings/bank-accounts/hooks/use-bank-accounts";

type Props = {
  open: boolean;
  onClose: () => void;
  isLoading?: boolean;
  onConfirm: (bankAccountId: string) => void;
};

/** Mirrors admin's issue-invoice-sheet.tsx — select which bank account's
 * details appear on the invoice at issuance. Cannot be changed after. */
export function IssueInvoiceSheet({ open, onClose, isLoading, onConfirm }: Props) {
  const { data: accounts = [], isLoading: loadingAccounts } = useListBankAccounts();
  const [selected, setSelected] = useState<string | null>(null);

  const handleClose = () => {
    onClose();
    setSelected(null);
  };

  const canConfirm = !!selected && !isLoading;

  return (
    <SheetModal visible={open} onClose={handleClose} sheetStyle={{ maxHeight: "80%" }}>
      <Text style={styles.title}>Issue invoice</Text>
      <Text style={styles.subtitle}>
        Select the bank account to include on this invoice. This cannot be changed after issuing.
      </Text>

      {loadingAccounts && (
        <View style={styles.loading}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      )}

      {!loadingAccounts && accounts.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            No bank accounts configured. Add one under Invoice Settings before issuing.
          </Text>
        </View>
      )}

      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {accounts.map((acc: BankAccount) => {
          const isSelected = selected === acc.id;
          return (
            <Pressable
              key={acc.id}
              style={[styles.row, isSelected && styles.rowSelected]}
              onPress={() => setSelected(acc.id)}
            >
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{acc.label}</Text>
                <Text style={styles.rowMeta}>
                  {acc.bankName} · {acc.accountName}
                </Text>
                <Text style={styles.rowNumber}>
                  {acc.accountNumber}
                  {acc.tin && ` · TIN: ${acc.tin}`}
                </Text>
              </View>
              {isSelected && (
                <Feather name="check" size={18} color={Colors.primary} />
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable style={styles.cancelBtn} onPress={handleClose} disabled={isLoading}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
        <Pressable
          style={[styles.confirmBtn, !canConfirm && styles.confirmBtnDisabled]}
          disabled={!canConfirm}
          onPress={() => selected && onConfirm(selected)}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.confirmText}>Issue invoice</Text>
          )}
        </Pressable>
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  subtitle: { fontSize: 13, color: Colors.placeholder, marginTop: 6, marginBottom: 16 },
  loading: { paddingVertical: 24, alignItems: "center" },
  empty: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 20,
  },
  emptyText: { fontSize: 13, color: Colors.placeholder, textAlign: "center" },
  list: { maxHeight: 320 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  rowSelected: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  rowText: { flex: 1, gap: 2 },
  rowLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  rowMeta: { fontSize: 12, color: Colors.placeholder },
  rowNumber: { fontSize: 12, color: Colors.placeholder },
  footer: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 16 },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cancelText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  confirmBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    minWidth: 120,
    alignItems: "center",
  },
  confirmBtnDisabled: { opacity: 0.5 },
  confirmText: { fontSize: 14, fontWeight: "600", color: "#fff" },
});
