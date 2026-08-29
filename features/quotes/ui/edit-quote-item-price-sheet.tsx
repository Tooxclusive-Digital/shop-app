import { View, Text, Pressable, StyleSheet, TextInput } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { useUpdateQuoteItems } from "../hooks/use-quotes";
import { Button } from "@/shared/ui/button";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import type { QuoteItem } from "../types/quote.type";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

type Props = {
  open: boolean;
  onClose: () => void;
  quoteId: string;
  item: QuoteItem;
  currency?: string;
};

export function EditQuoteItemPriceSheet({
  open,
  onClose,
  quoteId,
  item,
  currency,
}: Props) {
  const { money } = useFormatMoney();
  const updateItems = useUpdateQuoteItems();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const hasPrice = item.unitPriceMinor !== null;
  const original = item.unitPriceMinor ?? 0;
  const newPrice = Number(value);
  const hasChange = value !== "" && !isNaN(newPrice) && newPrice !== original;
  const saving = hasChange && hasPrice && newPrice < original;

  const handleSave = async () => {
    const num = Number(value);
    if (value === "" || isNaN(num) || num < 0) {
      setError("Enter a valid price");
      return;
    }
    // The column is whole naira only — reject decimals rather than let the
    // backend truncate.
    if (!Number.isInteger(num)) {
      setError("Enter a whole naira amount");
      return;
    }
    setError(null);
    try {
      await updateItems.mutateAsync({
        quoteId,
        items: [{ itemId: item.id, unitPriceMinor: num }],
      });
      setValue("");
      onClose();
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ?? "Could not update price — please try again.",
      );
    }
  };

  return (
    <SheetModal
      visible={open}
      onClose={onClose}
      keyboardAvoiding
      padded={false}
      showHandle={true}
    >
      <View style={styles.header}>
        <Text style={styles.title}>
          {hasPrice ? "Edit Unit Price" : "Set Unit Price"}
        </Text>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={22} color="#8888a0" />
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.itemBox}>
          <Text style={styles.itemLabel}>Item</Text>
          <Text style={styles.itemName}>{item.nameSnapshot}</Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Current price</Text>
          <Text style={styles.priceValue}>
            {hasPrice ? money(original, currency) : "Not quoted yet"}
          </Text>
        </View>

        <Text style={styles.label}>New price ({currency ?? "NGN"})</Text>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={(v) => {
            setValue(v);
            setError(null);
          }}
          keyboardType="decimal-pad"
          placeholder={hasPrice ? String(original) : "e.g. 25000"}
          placeholderTextColor="#8888a0"
        />

        {hasChange && (
          <View style={styles.previewBox}>
            {hasPrice && (
              <View style={styles.previewRow}>
                <Text style={styles.previewLabel}>Was</Text>
                <Text style={styles.previewOld}>
                  {money(original, currency)}
                </Text>
              </View>
            )}
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Now</Text>
              <Text
                style={[
                  styles.previewNew,
                  { color: saving ? "#16a34a" : "#d97706" },
                ]}
              >
                {money(newPrice, currency)}
              </Text>
            </View>
            {saving && (
              <View style={[styles.previewRow, styles.savingRow]}>
                <Text style={styles.previewLabel}>Customer saves</Text>
                <Text style={styles.savingValue}>
                  {money(original - newPrice, currency)}
                </Text>
              </View>
            )}
          </View>
        )}

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Button
          onPress={handleSave}
          loading={updateItems.isPending}
          disabled={!hasChange}
        >
          Save Price
        </Button>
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
    borderBottomColor: "#f4f4f8",
  },
  title: { fontSize: 17, fontWeight: "600", color: "#1a1a2e" },
  body: { padding: 20, gap: 12 },
  itemBox: {
    backgroundColor: "#f4f4f8",
    borderRadius: 12,
    padding: 12,
    gap: 2,
  },
  itemLabel: { fontSize: 11, color: "#8888a0" },
  itemName: { fontSize: 14, fontWeight: "600", color: "#1a1a2e" },
  priceRow: { flexDirection: "row", justifyContent: "space-between" },
  priceLabel: { fontSize: 13, color: "#8888a0" },
  priceValue: { fontSize: 13, fontWeight: "600", color: "#1a1a2e" },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#8888a0",
    textTransform: "uppercase",
  },
  input: {
    borderWidth: 1,
    borderColor: "#e2e2ef",
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 16,
    color: "#1a1a2e",
    backgroundColor: "#f9f9fb",
  },
  previewBox: {
    backgroundColor: "#f9f9fb",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e2ef",
    padding: 12,
    gap: 8,
  },
  previewRow: { flexDirection: "row", justifyContent: "space-between" },
  previewLabel: { fontSize: 13, color: "#8888a0" },
  previewOld: {
    fontSize: 13,
    color: "#8888a0",
    textDecorationLine: "line-through",
  },
  previewNew: { fontSize: 13, fontWeight: "600" },
  savingRow: {
    borderTopWidth: 1,
    borderTopColor: "#e2e2ef",
    paddingTop: 8,
    marginTop: 4,
  },
  savingValue: { fontSize: 13, fontWeight: "600", color: "#16a34a" },
  errorBox: {
    backgroundColor: "#fef2f2",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: "#dc2626" },
});
