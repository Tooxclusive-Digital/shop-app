import { View, Text, Pressable, StyleSheet, TextInput } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import {
  useAddOrderCustomItem,
  useUpdateOrderCustomItem,
} from "../hooks/use-orders";
import { Button } from "@/shared/ui/button";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { Colors } from "@/shared/constants/colors";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { askToOwe, OrderWillOweError } from "../lib/order-will-owe";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Leave out with onPick, for an order that doesn't exist yet. */
  orderId?: string;
  currency?: string;
  /** Pick mode: hand the line back instead of adding it to an order
   * (the New order screen). */
  onPick?: (item: { name: string; unitPrice: number; quantity: number }) => void;
  // Omit to add a new custom line — pass to edit an existing one.
  editing?: {
    itemId: string;
    name: string;
    unitPrice: string | number;
    quantity: number;
  } | null;
};

export function OrderCustomItemSheet({
  open,
  onClose,
  orderId,
  currency,
  editing,
  onPick,
}: Props) {
  const addItem = useAddOrderCustomItem();
  const updateItem = useUpdateOrderCustomItem();
  const { money } = useFormatMoney();

  const [name, setName] = useState(editing?.name ?? "");
  const [price, setPrice] = useState(
    editing ? String(editing.unitPrice ?? "") : "",
  );
  const [quantity, setQuantity] = useState(String(editing?.quantity ?? 1));
  const [error, setError] = useState<string | null>(null);

  const isEditing = !!editing;
  const isPending = addItem.isPending || updateItem.isPending;

  const handleClose = () => {
    setName("");
    setPrice("");
    setQuantity("1");
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError("Item name is required");
      return;
    }
    const priceNum = Number(price);
    if (!priceNum || priceNum <= 0) {
      setError("Enter a valid price");
      return;
    }
    const qtyNum = Math.trunc(Number(quantity));
    if (!qtyNum || qtyNum <= 0) {
      setError("Enter a valid quantity");
      return;
    }

    if (onPick) {
      onPick({ name: name.trim(), unitPrice: priceNum, quantity: qtyNum });
      handleClose();
      return;
    }
    if (!orderId) return;

    const save = (acceptOwing?: boolean) =>
      isEditing
        ? updateItem.mutateAsync({
            orderId,
            itemId: editing.itemId,
            name: name.trim(),
            unitPrice: priceNum,
            quantity: qtyNum,
            acceptOwing,
          })
        : addItem.mutateAsync({
            orderId,
            name: name.trim(),
            unitPrice: priceNum,
            quantity: qtyNum,
            acceptOwing,
          });

    try {
      try {
        await save();
      } catch (e) {
        // A paid order: ask before it goes back to awaiting payment.
        if (!(e instanceof OrderWillOweError)) throw e;
        if (!(await askToOwe(e, name.trim(), (n) => money(n, currency)))) {
          return;
        }
        await save(true);
      }
      handleClose();
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ??
          "Could not save custom item — please try again.",
      );
    }
  };

  return (
    <SheetModal
      visible={open}
      onClose={handleClose}
      keyboardAvoiding
      padded={false}
      showHandle={true}
    >
      <View style={styles.header}>
        <Text style={styles.title}>
          {isEditing ? "Edit Custom Item" : "Add Custom Item"}
        </Text>
        <Pressable onPress={handleClose} hitSlop={8}>
          <Feather name="x" size={22} color={Colors.placeholder} />
        </Pressable>
      </View>

      <View style={styles.body}>
        <Text style={styles.label}>Item name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={(v) => {
            setName(v);
            setError(null);
          }}
          placeholder="e.g. Delivery fee"
          placeholderTextColor={Colors.placeholder}
          autoFocus
        />

        <Text style={styles.label}>Price ({currency ?? "NGN"})</Text>
        <TextInput
          style={styles.input}
          value={price}
          onChangeText={(v) => {
            setPrice(v);
            setError(null);
          }}
          placeholder="0"
          placeholderTextColor={Colors.placeholder}
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Quantity</Text>
        <TextInput
          style={styles.input}
          value={quantity}
          onChangeText={(v) => {
            setQuantity(v);
            setError(null);
          }}
          placeholder="1"
          placeholderTextColor={Colors.placeholder}
          keyboardType="number-pad"
        />

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Button onPress={handleSubmit} loading={isPending}>
          {isEditing ? "Save" : "Add to order"}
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
    borderBottomColor: Colors.borderFaint,
  },
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 20, gap: 12 },
  label: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 16,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  errorBox: {
    backgroundColor: "#fef2f2",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: "#dc2626" },
});
