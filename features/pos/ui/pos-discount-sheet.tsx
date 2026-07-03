// features/pos/ui/pos-discount-sheet.tsx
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
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";

type Props = {
  open: boolean;
  onClose: () => void;
  onAdd: (label: string, amount: number) => void;
  subtotal: number;
};

export function POSDiscountSheet({ open, onClose, onAdd, subtotal }: Props) {
  const [label, setLabel] = useState("");
  const [type, setType] = useState<"fixed" | "percent">("fixed");
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const computedAmount = (() => {
    const v = Number(value);
    if (!v) return 0;
    if (type === "percent") return Math.round((v / 100) * subtotal);
    return v;
  })();

  const handleAdd = () => {
    if (!label.trim()) {
      setError("Label is required");
      return;
    }
    const v = Number(value);
    if (!v || v <= 0) {
      setError("Enter a valid amount");
      return;
    }
    if (computedAmount > subtotal) {
      setError("Discount cannot exceed subtotal");
      return;
    }
    onAdd(label.trim(), computedAmount);
    setLabel("");
    setValue("");
    setError(null);
    onClose();
  };

  const handleClose = () => {
    setLabel("");
    setValue("");
    setError(null);
    onClose();
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <Pressable style={styles.backdrop} onPress={handleClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Add Discount</Text>
            <Pressable onPress={handleClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={Colors.placeholder} />
            </Pressable>
          </View>

          <View style={styles.body}>
            <Text style={styles.label}>Label</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Staff discount"
              placeholderTextColor={Colors.placeholder}
              value={label}
              onChangeText={(v) => {
                setLabel(v);
                setError(null);
              }}
              autoFocus
            />

            <Text style={[styles.label, { marginTop: 14 }]}>Type</Text>
            <View style={styles.typeRow}>
              <Pressable
                style={[
                  styles.typeBtn,
                  type === "fixed" && styles.typeBtnActive,
                ]}
                onPress={() => setType("fixed")}
              >
                <Text
                  style={[
                    styles.typeBtnText,
                    type === "fixed" && styles.typeBtnTextActive,
                  ]}
                >
                  Fixed (₦)
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.typeBtn,
                  type === "percent" && styles.typeBtnActive,
                ]}
                onPress={() => setType("percent")}
              >
                <Text
                  style={[
                    styles.typeBtnText,
                    type === "percent" && styles.typeBtnTextActive,
                  ]}
                >
                  Percentage (%)
                </Text>
              </Pressable>
            </View>

            <Text style={[styles.label, { marginTop: 14 }]}>
              {type === "fixed" ? "Amount (₦)" : "Percentage (%)"}
            </Text>
            <TextInput
              style={styles.input}
              placeholder={type === "fixed" ? "0" : "10"}
              placeholderTextColor={Colors.placeholder}
              value={value}
              onChangeText={(v) => {
                setValue(v);
                setError(null);
              }}
              keyboardType="number-pad"
            />

            {computedAmount > 0 && (
              <Text style={styles.preview}>
                Discount: ₦{computedAmount.toLocaleString("en-NG")}
              </Text>
            )}

            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
          </View>

          <View style={styles.footer}>
            <Button onPress={handleAdd} disabled={!label.trim() || !value}>
              Apply Discount
            </Button>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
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
  body: { padding: 16 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 6,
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
  typeRow: { flexDirection: "row", gap: 10 },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    alignItems: "center",
  },
  typeBtnActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  typeBtnText: { fontSize: 13, color: Colors.placeholder, fontWeight: "500" },
  typeBtnTextActive: { color: Colors.primary },
  preview: {
    marginTop: 10,
    fontSize: 13,
    color: Colors.primary,
    fontWeight: "600",
  },
  errorBox: {
    marginTop: 12,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  footer: { padding: 16, paddingBottom: 32 },
});
