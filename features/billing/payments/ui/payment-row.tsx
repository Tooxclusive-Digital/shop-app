import { View, Text, Pressable, StyleSheet } from "react-native";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { PAYMENT_METHOD_LABEL } from "../constants/payment-status";
import { Colors } from "@/shared/constants/colors";
import type { Payment } from "../types/payment.type";

type Props = {
  payment: Payment;
  onPress: () => void;
  last?: boolean;
};

export function PaymentRow({ payment, onPress, last }: Props) {
  const { money } = useFormatMoney();
  const method = PAYMENT_METHOD_LABEL[payment.method] ?? payment.method;
  const amount = money(Number(payment.amountMinor ?? 0) / 100, payment.currency);
  const customer = customerName(payment);
  const invoiceNumber = (payment as any).invoiceNumber;
  const orderNumber = (payment as any).orderNumber;

  function customerName(payment: Payment): string | null {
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

    // No name anywhere: the method is already on the line under it.
    return null;
  }

  // Who paid leads; how, and against which invoice and order, under it
  // as plain text (redesign, 2026-11-06: no tinted ID chips). The
  // reference is on the payment's own sheet.
  const sub = [method, invoiceNumber, orderNumber]
    .filter(Boolean)
    .join(" · ");

  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        !last && styles.divider,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <View style={styles.left}>
        <Text
          style={[styles.customer, !customer && styles.customerMuted]}
          numberOfLines={1}
        >
          {customer ?? "No customer"}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {sub}
        </Text>
      </View>
      <Text style={styles.amount}>{amount}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 12,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  pressed: { opacity: 0.6 },
  left: { flex: 1, minWidth: 0, gap: 3 },
  customer: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  customerMuted: { color: Colors.foregroundMuted },
  sub: { fontSize: 13, color: Colors.foregroundMuted },
  amount: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
    flexShrink: 0,
  },
});
