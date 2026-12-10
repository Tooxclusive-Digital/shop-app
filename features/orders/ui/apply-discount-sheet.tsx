import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { useApplyDiscount, useRemoveDiscount } from "../hooks/use-orders";
import { Button } from "@/shared/ui/button";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { attemptPaidEdit } from "../lib/paid-order-edits";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  currency?: string;
  currentDiscount?: string | number | null;
  /** Someone to hold store credit, should the discount take a part-paid
   * order below what's been paid. */
  hasCustomer?: boolean;
};

export function ApplyDiscountSheet({
  open,
  onClose,
  orderId,
  currency,
  currentDiscount,
  hasCustomer = false,
}: Props) {
  const { money } = useFormatMoney();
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
      // On a paid order: below what's been paid asks to keep the
      // difference as credit, above it asks to leave the order owing.
      const saved = await attemptPaidEdit(
        (flags) =>
          applyDiscount.mutateAsync({ orderId, type, value: num, ...flags }),
        { money: (n) => money(n, currency), hasCustomer, edit: "That discount" },
      );
      if (!saved) return;
      setValue("");
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not apply discount — please try again.");
    }
  };

  const handleRemove = async () => {
    try {
      const saved = await attemptPaidEdit(
        (flags) => removeDiscount.mutateAsync({ orderId, ...flags }),
        {
          money: (n) => money(n, currency),
          hasCustomer,
          edit: "Removing the discount",
        },
      );
      if (!saved) return;
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not remove discount — please try again.");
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
            {hasDiscount ? "Update Discount" : "Apply Discount"}
          </Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color="#8888a0" />
          </Pressable>
        </View>

        <View style={styles.body}>
          {hasDiscount && (
            <View style={styles.currentBox}>
              <Text style={styles.currentLabel}>Current discount</Text>
              <Text style={styles.currentValue}>
                {money(Number(currentDiscount ?? 0), currency)}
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
      </SheetModal>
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
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  body: { padding: 20, gap: 12 },
  currentBox: {
    backgroundColor: Colors.muted,
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  currentLabel: { fontSize: 13, color: Colors.placeholder },
  currentValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  label: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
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
