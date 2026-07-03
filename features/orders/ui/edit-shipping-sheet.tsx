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
import { useUpdateShippingFee } from "../hooks/use-orders";
import { Button } from "@/shared/ui/button";
import { formatMoneyNGN } from "@/shared/utils/format-naira";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  currentShipping?: string | number | null;
  currency?: string;
};

export function EditShippingSheet({
  open,
  onClose,
  orderId,
  currentShipping,
  currency,
}: Props) {
  const updateShipping = useUpdateShippingFee();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    const num = Number(value);
    if (isNaN(num) || num < 0) {
      setError("Enter a valid amount");
      return;
    }
    setError(null);
    try {
      await updateShipping.mutateAsync({ orderId, amount: num });
      setValue("");
      onClose();
    } catch (e: any) {
      setError(e.message ?? "Failed to update shipping");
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
          <Text style={styles.title}>Edit Shipping Fee</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={22} color="#8888a0" />
          </Pressable>
        </View>

        <View style={styles.body}>
          {currentShipping != null && (
            <View style={styles.currentBox}>
              <Text style={styles.currentLabel}>Current shipping</Text>
              <Text style={styles.currentValue}>
                {formatMoneyNGN(Number(currentShipping ?? 0))}
              </Text>
            </View>
          )}

          <Text style={styles.label}>New amount ({currency ?? "NGN"})</Text>
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={setValue}
            keyboardType="decimal-pad"
            placeholder="e.g. 1500"
            placeholderTextColor="#8888a0"
          />

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button onPress={handleSave} loading={updateShipping.isPending}>
            Save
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
  currentBox: {
    backgroundColor: "#f4f4f8",
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  currentLabel: { fontSize: 13, color: "#8888a0" },
  currentValue: { fontSize: 13, fontWeight: "700", color: "#1a1a2e" },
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
  errorBox: {
    backgroundColor: "#fef2f2",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: "#dc2626" },
});
