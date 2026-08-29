import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Modal,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useGetTaxes } from "@/features/settings/tax/hooks/use-taxes";
import { useUpdateQuoteItems } from "../hooks/use-quotes";
import { Colors } from "@/shared/constants/colors";
import type { QuoteItem } from "../types/quote.type";

type Props = {
  open: boolean;
  onClose: () => void;
  quoteId: string;
  storeId?: string | null;
  item: QuoteItem;
};

// Mirrors invoice-lines-card.tsx's TaxSelector exactly — same backdrop +
// sliding sheet + checkmark list, not the shared SheetModal — so tax
// selection looks and behaves identically wherever it appears in the app.
function formatRate(rateBps: number): string {
  const pct = rateBps / 100;
  return parseFloat(pct.toFixed(2)).toString();
}

export function QuoteItemTaxSheet({
  open,
  onClose,
  quoteId,
  storeId,
  item,
}: Props) {
  const { data: taxes, isLoading } = useGetTaxes(storeId, "active");
  const updateItems = useUpdateQuoteItems();

  const applyTax = async (taxId: string | null) => {
    onClose();
    try {
      await updateItems.mutateAsync({
        quoteId,
        items: [{ itemId: item.id, taxId }],
      });
    } catch {
      // silent — query will refetch and show the pre-change value
    }
  };

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.pickerSheet}>
        <View style={styles.pickerHandle} />
        <View style={styles.pickerHeader}>
          <Text style={styles.pickerTitle}>Select Tax</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={20} color={Colors.placeholder} />
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="small" color={Colors.primary} />
          </View>
        ) : (
          <>
            <Pressable
              style={[styles.taxOption, !item.taxId && styles.taxOptionActive]}
              onPress={() => applyTax(null)}
            >
              <Text
                style={[
                  styles.taxOptionText,
                  !item.taxId && styles.taxOptionTextActive,
                ]}
              >
                No tax
              </Text>
              {!item.taxId && (
                <Feather name="check" size={18} color={Colors.primary} />
              )}
            </Pressable>

            <FlatList
              data={taxes ?? []}
              keyExtractor={(t) => t.id}
              renderItem={({ item: tax }) => (
                <Pressable
                  style={[
                    styles.taxOption,
                    item.taxId === tax.id && styles.taxOptionActive,
                  ]}
                  onPress={() => applyTax(tax.id)}
                >
                  <View>
                    <Text
                      style={[
                        styles.taxOptionText,
                        item.taxId === tax.id && styles.taxOptionTextActive,
                      ]}
                    >
                      {tax.name}
                    </Text>
                    <Text style={styles.taxOptionRate}>
                      {formatRate(tax.rateBps)}%
                    </Text>
                  </View>
                  {item.taxId === tax.id && (
                    <Feather name="check" size={18} color={Colors.primary} />
                  )}
                </Pressable>
              )}
              ListFooterComponent={<View style={{ height: 40 }} />}
            />
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  pickerSheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "60%",
  },
  pickerHandle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 12,
  },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  pickerTitle: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  loading: { paddingVertical: 40, alignItems: "center" },
  taxOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  taxOptionActive: { backgroundColor: Colors.primaryLight },
  taxOptionText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  taxOptionTextActive: { color: Colors.primary },
  taxOptionRate: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
});
