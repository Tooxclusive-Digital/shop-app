import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { PAYMENT_METHOD_LABEL } from "../constants/payment-status";
import { Colors } from "@/shared/constants/colors";
import type { Payment } from "../types/payment.type";
import { FormattedDate } from "@/shared/utils/format-date";
import { useMemo } from "react";

type Props = {
  payment: Payment;
  onPress: () => void;
  showDivider?: boolean;
};

export function PaymentRow({ payment, onPress, showDivider }: Props) {
  const { money } = useFormatMoney();
  const date = payment.createdAt ? (
    <FormattedDate date={payment.createdAt} />
  ) : (
    "—"
  );
  const method = PAYMENT_METHOD_LABEL[payment.method] ?? payment.method;
  const amount = money(Number(payment.amountMinor ?? 0) / 100, payment.currency);
  const customer = customerName(payment);
  const invoiceNumber = (payment as any).invoiceNumber;
  const orderNumber = (payment as any).orderNumber;

  function customerName(payment: Payment): string {
    // 1. customerSnapshot from invoice join
    const snap = (payment as any).customerSnapshot as any;
    if (snap?.name) return snap.name;
    if (snap?.displayName) return snap.displayName;
    if (snap?.email) return snap.email;

    // 2. invoiceMeta fallback
    const meta = (payment as any).invoiceMeta as any;
    if (meta?.customerName) return meta.customerName;
    if (meta?.customerEmail) return meta.customerEmail;

    // 3. payment meta fallback
    const payMeta = payment.meta as any;
    if (payMeta?.customerName) return payMeta.customerName;
    if (payMeta?.email) return payMeta.email;

    // 4. fallback by method/provider
    if (payment.provider === "paystack" || payment.provider === "stripe") {
      return "Online Payment";
    }
    if (payment.method === "gateway") return "Online Payment";
    if (payment.method === "bank_transfer") return "Bank Transfer";
    if (payment.method === "cash") return "Cash Payment";
    if (payment.method === "card_manual") return "Card Payment";

    return "—";
  }

  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        showDivider && styles.rowDivider,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
    >
      <View style={styles.info}>
        {/* Top row: customer name (left) + amount (right) */}
        <View style={styles.topRow}>
          <Text style={styles.customer} numberOfLines={1}>
            {customer}
          </Text>
          <Text style={styles.amount}>{amount}</Text>
        </View>

        {/* Method + date */}
        <Text style={styles.meta}>
          {method} · {date}
        </Text>

        {/* Invoice / order chips */}
        {(invoiceNumber || orderNumber) && (
          <View style={styles.refRow}>
            {invoiceNumber && (
              <View style={styles.refChip}>
                <Feather
                  name="file-text"
                  size={10}
                  color={Colors.placeholder}
                />
                <Text style={styles.refChipText}>{invoiceNumber}</Text>
              </View>
            )}
            {orderNumber && (
              <View style={styles.refChip}>
                <Feather
                  name="file-text"
                  size={10}
                  color={Colors.placeholder}
                />
                <Text style={styles.refChipText}>{orderNumber}</Text>
              </View>
            )}
          </View>
        )}

        {/* Payment reference */}
        {payment.reference && (
          <Text style={styles.ref} numberOfLines={1}>
            Ref: {payment.reference}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  pressed: { backgroundColor: Colors.muted },
  info: { flex: 1, gap: 4 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  customer: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: Colors.foreground,
  },
  amount: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
    flexShrink: 0,
  },
  meta: { fontSize: 12, color: Colors.placeholder },
  refRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  refChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    backgroundColor: Colors.muted,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  refChipText: { fontSize: 10, fontWeight: "600", color: Colors.placeholder },
  ref: { fontSize: 11, color: Colors.subtle },
});
