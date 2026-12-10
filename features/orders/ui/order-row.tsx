import { View, Text, Pressable, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { isDelivered } from "../hooks/use-order-delivered";
import { StatusDot } from "@/shared/ui/status-dot";
import type { Order } from "../types/order.type";
import { ORDER_STATUS_CONFIG } from "../constants/order-tabs";

type Props = {
  order: Order;
  onPress: () => void;
  last?: boolean;
};

/** "Walnut lobby sofa +3 more", or "4 items" when there's no name. */
export function itemSummary(order: Order): string | null {
  const count = order.itemCount ?? 0;
  if (order.firstItemName) {
    return count > 1
      ? `${order.firstItemName} +${count - 1} more`
      : order.firstItemName;
  }
  return count > 0 ? `${count} item${count !== 1 ? "s" : ""}` : null;
}

/**
 * One order in the list: who it's for first, then the number and what's
 * in it; the total in a right-hand column with the status under it as a
 * dot (redesign, 2026-11-06). No product thumbnail: most orders had the
 * grey placeholder box, which said nothing.
 */
export function OrderRow({ order, onPress, last }: Props) {
  const { money } = useFormatMoney();
  const status = ORDER_STATUS_CONFIG[order.status] ?? {
    label: order.status,
    color: Colors.cancelledText,
  };
  const items = itemSummary(order);
  // Two bookings for the same service otherwise read the same; the
  // appointment time tells them apart.
  const appointment = order.firstItemAppointmentAt
    ? new Date(order.firstItemAppointmentAt).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : null;
  const sub = [`#${order.orderNumber}`, appointment ?? items]
    .filter(Boolean)
    .join(" · ");

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.row,
        !last && styles.divider,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.left}>
        <Text
          style={[styles.title, !order.customerName && styles.titleMuted]}
          numberOfLines={1}
        >
          {order.customerName || "No customer"}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {sub}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.amount} numberOfLines={1}>
          {money(Number(order.total ?? 0), order.currency)}
        </Text>
        <StatusDot
          label={
            isDelivered(order.status, order.deliveryStatus)
              ? `${status.label} · Delivered`
              : status.label
          }
          color={status.color}
        />
      </View>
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
  title: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  titleMuted: { color: Colors.foregroundMuted },
  sub: { fontSize: 13, color: Colors.foregroundMuted },
  right: { alignItems: "flex-end", gap: 3, flexShrink: 0, maxWidth: "45%" },
  amount: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
});
