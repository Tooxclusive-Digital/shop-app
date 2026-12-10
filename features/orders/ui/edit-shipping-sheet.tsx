import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
} from "react-native";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { useUpdateShippingFee } from "../hooks/use-orders";
import { Button } from "@/shared/ui/button";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { attemptPaidEdit } from "../lib/paid-order-edits";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  currentShipping?: string | number | null;
  currency?: string;
  /** Someone to hold store credit, should a lower fee take a paid order
   * below what's been paid. */
  hasCustomer?: boolean;
};

export function EditShippingSheet({
  open,
  onClose,
  orderId,
  currentShipping,
  currency,
  hasCustomer = false,
}: Props) {
  const { money } = useFormatMoney();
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
      // On a paid order a lower fee asks to keep the difference as
      // store credit, a higher one to leave the order owing (admin #277).
      const saved = await attemptPaidEdit(
        (flags) => updateShipping.mutateAsync({ orderId, amount: num, ...flags }),
        {
          money: (n) => money(n, currency),
          hasCustomer,
          edit: "That shipping fee",
        },
      );
      if (!saved) return;
      setValue("");
      onClose();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not update shipping — please try again.");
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
          <Text style={styles.title}>Edit Shipping Fee</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Feather name="x" size={22} color="#8888a0" />
          </Pressable>
        </View>

        <View style={styles.body}>
          {currentShipping != null && (
            <View style={styles.currentBox}>
              <Text style={styles.currentLabel}>Current shipping</Text>
              <Text style={styles.currentValue}>
                {money(Number(currentShipping ?? 0), currency)}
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
      </SheetModal>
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
  title: { fontSize: 17, fontWeight: "600", color: "#1a1a2e" },
  body: { padding: 20, gap: 12 },
  currentBox: {
    backgroundColor: "#f4f4f8",
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  currentLabel: { fontSize: 13, color: "#8888a0" },
  currentValue: { fontSize: 13, fontWeight: "600", color: "#1a1a2e" },
  label: { fontSize: 12, fontWeight: "600", color: "#8888a0" },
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
