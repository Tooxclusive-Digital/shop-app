import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useUpdateOrderItem } from "../hooks/use-orders";
import { Button } from "@/shared/ui/button";
import { formatMoneyNGN } from "@/shared/utils/format-naira";
import type { OrderItem } from "../types/order.type";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  item: OrderItem;
  currency?: string;
};

export function EditItemPriceSheet({
  open,
  onClose,
  orderId,
  item,
  currency,
}: Props) {
  const updateItem = useUpdateOrderItem();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const original = Number(item.unitPrice ?? 0);
  const newPrice = Number(value);
  const hasChange = value !== "" && !isNaN(newPrice) && newPrice !== original;
  const saving = hasChange && newPrice < original;

  const handleSave = async () => {
    const num = Number(value);
    if (isNaN(num) || num < 0) {
      setError("Enter a valid price");
      return;
    }
    setError(null);
    try {
      await updateItem.mutateAsync({
        orderId,
        itemId: item.id,
        unitPrice: num,
      });
      setValue("");
      onClose();
    } catch (e: any) {
      setError(e.message ?? "Failed to update price");
    }
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.sheet}
      >
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>Edit Item Price</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={22} color="#8888a0" />
          </Pressable>
        </View>

        <View style={styles.body}>
          <View style={styles.itemBox}>
            <Text style={styles.itemLabel}>Item</Text>
            <Text style={styles.itemName}>{item.name}</Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Original price</Text>
            <Text style={styles.priceValue}>{formatMoneyNGN(original)}</Text>
          </View>

          <Text style={styles.label}>New price ({currency ?? "NGN"})</Text>
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={setValue}
            keyboardType="decimal-pad"
            placeholder={`e.g. ${original}`}
            placeholderTextColor="#8888a0"
          />

          {hasChange && (
            <View style={styles.previewBox}>
              <View style={styles.previewRow}>
                <Text style={styles.previewLabel}>Was</Text>
                <Text style={styles.previewOld}>
                  {formatMoneyNGN(original)}
                </Text>
              </View>
              <View style={styles.previewRow}>
                <Text style={styles.previewLabel}>Now</Text>
                <Text
                  style={[
                    styles.previewNew,
                    { color: saving ? "#16a34a" : "#d97706" },
                  ]}
                >
                  {formatMoneyNGN(newPrice)}
                </Text>
              </View>
              {saving && (
                <View style={[styles.previewRow, styles.savingRow]}>
                  <Text style={styles.previewLabel}>Customer saves</Text>
                  <Text style={styles.savingValue}>
                    {formatMoneyNGN(original - newPrice)}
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
            loading={updateItem.isPending}
            disabled={!hasChange}
          >
            Save Price
          </Button>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 36,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: "#e2e2ef",
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f4f4f8",
  },
  title: { fontSize: 17, fontWeight: "700", color: "#1a1a2e" },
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
    fontWeight: "700",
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
  previewNew: { fontSize: 13, fontWeight: "700" },
  savingRow: {
    borderTopWidth: 1,
    borderTopColor: "#e2e2ef",
    paddingTop: 8,
    marginTop: 4,
  },
  savingValue: { fontSize: 13, fontWeight: "700", color: "#16a34a" },
  errorBox: {
    backgroundColor: "#fef2f2",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: "#dc2626" },
});
