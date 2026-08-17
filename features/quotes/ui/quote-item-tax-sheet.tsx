import { View, Text, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useGetTaxes } from "@/features/settings/tax/hooks/use-taxes";
import { useUpdateQuoteItems } from "../hooks/use-quotes";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { Colors } from "@/shared/constants/colors";
import type { QuoteItem } from "../types/quote.type";

type Props = {
  open: boolean;
  onClose: () => void;
  quoteId: string;
  storeId?: string | null;
  item: QuoteItem;
};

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
    await updateItems.mutateAsync({
      quoteId,
      items: [{ itemId: item.id, taxId }],
    });
    onClose();
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      padded={false}
      showHandle={true}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Select Tax</Text>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.placeholder} />
        </Pressable>
      </View>

      <View style={styles.body}>
        {isLoading ? (
          <ActivityIndicator size="small" color={Colors.primary} />
        ) : (
          <>
            <Pressable
              style={styles.row}
              onPress={() => applyTax(null)}
              disabled={updateItems.isPending}
            >
              <Text style={styles.rowLabel}>No tax</Text>
              {!item.taxId && (
                <Feather name="check" size={16} color={Colors.primary} />
              )}
            </Pressable>
            {(taxes ?? []).map((t) => (
              <Pressable
                key={t.id}
                style={styles.row}
                onPress={() => applyTax(t.id)}
                disabled={updateItems.isPending}
              >
                <Text style={styles.rowLabel}>
                  {t.name} ({(t.rateBps / 100).toFixed(2)}%)
                </Text>
                {item.taxId === t.id && (
                  <Feather name="check" size={16} color={Colors.primary} />
                )}
              </Pressable>
            ))}
          </>
        )}
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 12, gap: 2 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  rowLabel: { fontSize: 14, color: Colors.foreground },
});
