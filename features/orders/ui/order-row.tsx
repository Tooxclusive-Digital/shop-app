import { View, Text, Pressable, StyleSheet, Image } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { Order } from "../types/order.type";
import { ORDER_STATUS_CONFIG } from "../constants/order-tabs";
import { FormattedDate } from "@/shared/utils/format-date";

function StatusBadge({ status }: { status: string }) {
  const cfg = ORDER_STATUS_CONFIG[status] ?? {
    label: status,
    bg: "transparent",
    color: Colors.cancelledText,
  };
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

type Props = {
  order: Order;
  onPress: () => void;
  showDivider?: boolean;
};

export function OrderRow({ order, onPress, showDivider }: Props) {
  const date = order.createdAt ? (
    <FormattedDate date={new Date(order.createdAt)} />
  ) : (
    "—"
  );

  const itemCount = order.itemCount ?? 0;
  const firstItemName = order.firstItemName ?? null;
  const firstItemImageUrl = order.firstItemImageUrl ?? null;
  const appointmentAt = order.firstItemAppointmentAt
    ? new Date(order.firstItemAppointmentAt)
    : null;

  const itemSummary = firstItemName
    ? itemCount > 1
      ? `${firstItemName} +${itemCount - 1} more`
      : firstItemName
    : itemCount > 0
      ? `${itemCount} item${itemCount !== 1 ? "s" : ""}`
      : null;

  // Two bookings for the same service otherwise render as visually
  // identical rows ("Standard Glam +1 more" twice) — the appointment
  // time is what actually tells them apart.
  const appointmentLabel = appointmentAt
    ? appointmentAt.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : null;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        showDivider && styles.rowDivider,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
    >
      {/* Product image or placeholder */}
      {firstItemImageUrl ? (
        <Image
          source={{ uri: firstItemImageUrl }}
          style={styles.image}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.imagePlaceholder}>
          <Feather name="box" size={18} color={Colors.subtle} />
        </View>
      )}

      {/* Main info */}
      <View style={styles.info}>
        {/* Item name */}
        {itemSummary && (
          <Text style={styles.itemName} numberOfLines={1}>
            {itemSummary}
          </Text>
        )}

        {/* Item count + date */}
        <Text style={styles.meta}>
          {itemCount > 0
            ? `${itemCount} item${itemCount !== 1 ? "s" : ""}`
            : "—"}{" "}
          · {date}
        </Text>

        {appointmentLabel && (
          <View style={styles.appointmentRow}>
            <Feather name="clock" size={11} color={Colors.primary} />
            <Text style={styles.appointmentText}>{appointmentLabel}</Text>
          </View>
        )}
      </View>

      {/* Right: status + order number */}
      <View style={styles.right}>
        <StatusBadge status={order.status} />
        <Text style={styles.orderNumber}>#{order.orderNumber}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  pressed: { backgroundColor: Colors.muted },
  image: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    flexShrink: 0,
  },
  imagePlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  info: { flex: 1, gap: 3 },
  itemName: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.foreground,
  },
  meta: {
    fontSize: 12,
    color: Colors.foregroundMuted,
  },
  appointmentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  appointmentText: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.primary,
  },
  right: {
    alignItems: "flex-end",
    gap: 4,
    flexShrink: 0,
  },
  orderNumber: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.subtle,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
});
