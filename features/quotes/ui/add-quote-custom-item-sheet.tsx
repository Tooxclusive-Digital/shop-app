import { View, Text, Pressable, StyleSheet, TextInput } from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { useAddQuoteCustomItem } from "../hooks/use-quotes";
import { Button } from "@/shared/ui/button";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { Colors } from "@/shared/constants/colors";

type Props = {
  open: boolean;
  onClose: () => void;
  quoteId: string;
  currency?: string;
};

export function AddQuoteCustomItemSheet({
  open,
  onClose,
  quoteId,
  currency,
}: Props) {
  const addCustomItem = useAddQuoteCustomItem();

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState<string | null>(null);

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
    if (!Number.isInteger(priceNum)) {
      setError("Enter a whole naira amount");
      return;
    }
    const qtyNum = Math.trunc(Number(quantity));
    if (!qtyNum || qtyNum <= 0) {
      setError("Enter a valid quantity");
      return;
    }

    try {
      await addCustomItem.mutateAsync({
        quoteId,
        name: name.trim(),
        unitPrice: priceNum,
        quantity: qtyNum,
      });
      handleClose();
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ?? "Could not add custom item — please try again.",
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
        <Text style={styles.title}>Add Custom Item</Text>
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

        <Button onPress={handleSubmit} loading={addCustomItem.isPending}>
          Add to quote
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
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
    textTransform: "uppercase",
  },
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
