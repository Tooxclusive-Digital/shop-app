import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useApplyDiscount, useRemoveDiscount } from "../hooks/use-orders";
import { Button } from "@/shared/ui/button";
import { formatMoneyNGN } from "@/shared/utils/format-naira";
import { Colors } from "@/shared/constants/colors";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  currency?: string;
  currentDiscount?: string | number | null;
};

export function ApplyDiscountSheet({
  open,
  onClose,
  orderId,
  currency,
  currentDiscount,
}: Props) {
  const applyDiscount = useApplyDiscount();
  const removeDiscount = useRemoveDiscount();

  const [type, setType] = useState<"percent" | "flat">("percent");
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const hasDiscount = Number(currentDiscount ?? 0) > 0;

  const handleApply = async () => {
    const num = Number(value);
    if (!num || num <= 0) {
      setError("Enter a valid value");
      return;
    }
    if (type === "percent" && num > 100) {
      setError("Cannot exceed 100%");
      return;
    }
    setError(null);
    try {
      await applyDiscount.mutateAsync({ orderId, type, value: num });
      setValue("");
      onClose();
    } catch (e: any) {
      setError(e.message ?? "Failed to apply discount");
    }
  };

  const handleRemove = async () => {
    try {
      await removeDiscount.mutateAsync(orderId);
      onClose();
    } catch (e: any) {
      setError(e.message ?? "Failed to remove discount");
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
          <Text style={styles.title}>
            {hasDiscount ? "Update Discount" : "Apply Discount"}
          </Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={22} color="#8888a0" />
          </Pressable>
        </View>

        <View style={styles.body}>
          {hasDiscount && (
            <View style={styles.currentBox}>
              <Text style={styles.currentLabel}>Current discount</Text>
              <Text style={styles.currentValue}>
                {formatMoneyNGN(Number(currentDiscount ?? 0))}
              </Text>
            </View>
          )}

          <Text style={styles.label}>Type</Text>
          <View style={styles.typeRow}>
            {[
              { label: "Percentage (%)", value: "percent" },
              { label: `Flat (${currency ?? "NGN"})`, value: "flat" },
            ].map((t) => (
              <Pressable
                key={t.value}
                style={[
                  styles.typeChip,
                  type === t.value && styles.typeChipActive,
                ]}
                onPress={() => setType(t.value as any)}
              >
                <Text
                  style={[
                    styles.typeChipText,
                    type === t.value && styles.typeChipTextActive,
                  ]}
                >
                  {t.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>
            {type === "percent" ? "Percentage" : "Amount"}
          </Text>
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={setValue}
            keyboardType="decimal-pad"
            placeholder={type === "percent" ? "e.g. 10" : "e.g. 5000"}
            placeholderTextColor="#8888a0"
          />

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.buttons}>
            {hasDiscount && (
              <Pressable
                style={styles.removeBtn}
                onPress={handleRemove}
                disabled={removeDiscount.isPending}
              >
                {removeDiscount.isPending ? (
                  <ActivityIndicator size="small" color="#dc2626" />
                ) : (
                  <Text style={styles.removeBtnText}>Remove</Text>
                )}
              </Pressable>
            )}
            <Button
              onPress={handleApply}
              loading={applyDiscount.isPending}
              style={styles.applyBtn}
            >
              Apply
            </Button>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 36,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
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
    borderBottomColor: Colors.borderFaint,
  },
  title: { fontSize: 17, fontWeight: "700", color: Colors.foreground },
  body: { padding: 20, gap: 12 },
  currentBox: {
    backgroundColor: Colors.muted,
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  currentLabel: { fontSize: 13, color: Colors.placeholder },
  currentValue: { fontSize: 13, fontWeight: "700", color: Colors.foreground },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
  },
  typeRow: { flexDirection: "row", gap: 8 },
  typeChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    backgroundColor: Colors.muted,
  },
  typeChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  typeChipText: { fontSize: 13, fontWeight: "600", color: Colors.placeholder },
  typeChipTextActive: { color: "#fff" },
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
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    padding: 12,
  },
  errorText: { fontSize: 13, color: Colors.error },
  buttons: { flexDirection: "row", gap: 10, marginTop: 4 },
  removeBtn: {
    paddingHorizontal: 16,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.errorLight,
  },
  removeBtnText: { fontSize: 14, fontWeight: "600", color: Colors.error },
  applyBtn: { flex: 1 },
});
