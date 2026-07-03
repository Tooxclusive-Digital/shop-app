import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { Button } from "@/shared/ui/button";
import { CartItem, DiscountLine } from "./pos-checkout-screen";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { usePOSContext } from "@/shared/providers/pos-provider";

type PaymentMethod = "cash" | "pos_machine" | "bank_transfer";

type Props = {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  discounts: DiscountLine[];
  subtotal: number;
  totalDiscount: number;
  netPreTax: number;
  vatAmount: number;
  total: number;
  vatEnabled: boolean;
  taxLabel: string | null;
  storeId: string | null;
  onSuccess: () => void;
  formatMoney: (n: number) => string;
};

const PAYMENT_METHODS: { key: PaymentMethod; label: string; icon: string }[] = [
  { key: "cash", label: "Cash", icon: "cash-outline" },
  { key: "pos_machine", label: "POS Machine", icon: "card-outline" },
  { key: "bank_transfer", label: "Transfer", icon: "phone-portrait-outline" },
];

export function POSCheckoutSheet({
  open,
  onClose,
  cart,
  discounts,
  subtotal,
  totalDiscount,
  netPreTax,
  vatAmount,
  total,
  vatEnabled,
  taxLabel,
  storeId,
  onSuccess,
  formatMoney,
}: Props) {
  const axios = useAxiosAuth();
  const { locationId } = usePOSContext(); // ← from context

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const handleCheckout = async () => {
    if (!storeId) {
      setError("No store selected");
      return;
    }
    if (!locationId) {
      setError("Please select a fulfilment location in POS settings");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await axios.post("/api/orders/pos-checkout", {
        storeId,
        currency: "NGN",
        originInventoryLocationId: locationId,
        applyVat: vatEnabled,
        items: cart
          .filter((i) => i.type === "variant")
          .map((i) => ({
            variantId: i.id,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
          })),
        customItems: cart
          .filter((i) => i.type === "custom")
          .map((i) => ({
            name: i.name,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
          })),
        discounts,
        paymentMethod,
        customer:
          customerName.trim() || customerPhone.trim()
            ? { name: customerName.trim(), phone: customerPhone.trim() }
            : null,
        note: note.trim() || null,
      });

      const { orderNumber, totalMajor, receiptNumber } =
        res.data.data ?? res.data;

      Alert.alert(
        "Sale complete!",
        `${formatMoney(totalMajor)} received via ${
          PAYMENT_METHODS.find((m) => m.key === paymentMethod)?.label
        }\nOrder: #${orderNumber}${receiptNumber ? `\nReceipt: ${receiptNumber}` : ""}`,
        [
          {
            text: "Done",
            onPress: () => {
              handleClose();
              onSuccess();
            },
          },
        ],
      );
    } catch (e: any) {
      setError(e?.response?.data?.message ?? e?.message ?? "Checkout failed");
    } finally {
      setLoading(false);
    }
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
            <Text style={styles.title}>Checkout</Text>
            <Pressable onPress={handleClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={Colors.placeholder} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Order summary */}
            <Text style={styles.sectionLabel}>Order summary</Text>
            {cart.map((item) => (
              <View key={`${item.type}-${item.id}`} style={styles.summaryRow}>
                <Text style={styles.summaryName} numberOfLines={1}>
                  {item.name}
                  {item.variantTitle ? ` · ${item.variantTitle}` : ""} ×
                  {item.quantity}
                </Text>
                <Text style={styles.summaryTotal}>
                  {formatMoney(item.unitPrice * item.quantity)}
                </Text>
              </View>
            ))}

            {/* Totals breakdown */}
            <View style={styles.totalsBreakdown}>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Subtotal</Text>
                <Text style={styles.breakdownValue}>
                  {formatMoney(subtotal)}
                </Text>
              </View>

              {totalDiscount > 0 && (
                <View style={styles.breakdownRow}>
                  <Text
                    style={[styles.breakdownLabel, { color: Colors.error }]}
                  >
                    {discounts.map((d) => d.label).join(", ")}
                  </Text>
                  <Text
                    style={[styles.breakdownValue, { color: Colors.error }]}
                  >
                    −{formatMoney(totalDiscount)}
                  </Text>
                </View>
              )}

              {totalDiscount > 0 && vatAmount > 0 && (
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Net</Text>
                  <Text style={styles.breakdownValue}>
                    {formatMoney(netPreTax)}
                  </Text>
                </View>
              )}

              {vatEnabled && vatAmount > 0 && (
                <View style={styles.breakdownRow}>
                  <Text
                    style={[styles.breakdownLabel, { color: Colors.primary }]}
                  >
                    {taxLabel ?? "VAT"}
                  </Text>
                  <Text
                    style={[styles.breakdownValue, { color: Colors.primary }]}
                  >
                    +{formatMoney(vatAmount)}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.totalSummary}>
              <Text style={styles.totalSummaryLabel}>Total</Text>
              <Text style={styles.totalSummaryValue}>{formatMoney(total)}</Text>
            </View>

            {/* Payment method */}
            <Text style={[styles.sectionLabel, { marginTop: 20 }]}>
              Payment method
            </Text>
            <View style={styles.paymentRow}>
              {PAYMENT_METHODS.map((m) => {
                const isActive = paymentMethod === m.key;
                return (
                  <Pressable
                    key={m.key}
                    style={({ pressed }) => [
                      styles.payBtn,
                      isActive && styles.payBtnActive,
                      pressed && !isActive && { opacity: 0.7 },
                    ]}
                    onPress={() => setPaymentMethod(m.key)}
                  >
                    <View
                      style={[
                        styles.payBtnIconWrap,
                        isActive && styles.payBtnIconWrapActive,
                      ]}
                    >
                      <Ionicons
                        name={m.icon as any}
                        size={20}
                        color={isActive ? "#fff" : Colors.placeholder}
                      />
                    </View>
                    <Text
                      style={[
                        styles.payBtnText,
                        isActive && styles.payBtnTextActive,
                      ]}
                    >
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Customer */}
            <Text style={[styles.sectionLabel, { marginTop: 20 }]}>
              Customer <Text style={styles.optional}>(optional)</Text>
            </Text>
            <View style={styles.customerFields}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Name"
                placeholderTextColor={Colors.placeholder}
                value={customerName}
                onChangeText={setCustomerName}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Phone"
                placeholderTextColor={Colors.placeholder}
                value={customerPhone}
                onChangeText={setCustomerPhone}
                keyboardType="phone-pad"
              />
            </View>

            {/* Note */}
            <Text style={[styles.sectionLabel, { marginTop: 16 }]}>
              Note <Text style={styles.optional}>(optional)</Text>
            </Text>
            <TextInput
              style={[styles.input, styles.noteInput]}
              placeholder="Any notes for this sale..."
              placeholderTextColor={Colors.placeholder}
              value={note}
              onChangeText={setNote}
              multiline
            />

            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <View style={{ height: 16 }} />
          </ScrollView>

          <View style={styles.footer}>
            <Button onPress={handleCheckout} loading={loading}>
              {loading
                ? "Processing..."
                : `Complete Sale — ${formatMoney(total)}`}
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
    maxHeight: "92%",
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
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  optional: { fontWeight: "400", textTransform: "none", fontSize: 11 },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 5,
  },
  summaryName: {
    flex: 1,
    fontSize: 13,
    color: Colors.foreground,
    marginRight: 8,
  },
  summaryTotal: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  totalsBreakdown: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    gap: 5,
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  breakdownLabel: { fontSize: 13, color: Colors.placeholder },
  breakdownValue: { fontSize: 13, fontWeight: "500", color: Colors.foreground },
  totalSummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 10,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  totalSummaryLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.foreground,
  },
  totalSummaryValue: { fontSize: 18, fontWeight: "700", color: Colors.primary },
  paymentRow: { flexDirection: "row", gap: 8 },
  payBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    gap: 8,
  },
  payBtnActive: {
    backgroundColor: Colors.card,
    borderColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  payBtnIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  payBtnIconWrapActive: {
    backgroundColor: Colors.primary,
  },
  payBtnText: {
    fontSize: 11,
    color: Colors.placeholder,
    fontWeight: "500",
    textAlign: "center",
  },
  payBtnTextActive: {
    color: Colors.primary,
    fontWeight: "700",
  },
  customerFields: { flexDirection: "row", gap: 10 },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  noteInput: { height: 80, paddingTop: 12, textAlignVertical: "top" },
  errorBox: {
    marginTop: 12,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  footer: {
    padding: 16,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
});
