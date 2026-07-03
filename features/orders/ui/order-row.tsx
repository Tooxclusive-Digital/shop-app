import { View, Text, Pressable, StyleSheet, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { formatMoneyNGN } from "@/shared/utils/format-naira";
import { Colors } from "@/shared/constants/colors";
import type { Order } from "../types/order.type";
import { ORDER_STATUS_CONFIG } from "../constants/order-tabs";
import { FormattedDate } from "@/shared/utils/format-date";

function StatusBadge({ status }: { status: string }) {
  const cfg = ORDER_STATUS_CONFIG[status] ?? {
    label: status,
    bg: Colors.cancelledBg,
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
};

export function OrderRow({ order, onPress }: Props) {
  const date = order.createdAt ? (
    <FormattedDate date={new Date(order.createdAt)} />
  ) : (
    "—"
  );

  const itemCount = order.itemCount ?? 0;
  const firstItemName = order.firstItemName ?? null;
  const firstItemImageUrl = order.firstItemImageUrl ?? null;

  const itemSummary = firstItemName
    ? itemCount > 1
      ? `${firstItemName} +${itemCount - 1} more`
      : firstItemName
    : itemCount > 0
      ? `${itemCount} item${itemCount !== 1 ? "s" : ""}`
      : null;

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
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
          <Ionicons name="cube-outline" size={20} color={Colors.subtle} />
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

        {/* Channel + date */}
        <Text style={styles.meta}>
          {order.channel ?? "—"} · {date}
        </Text>

        {/* Order number + item count */}
        <View style={styles.bottomRow}>
          <Text style={styles.orderNumber}>#{order.orderNumber}</Text>
          {itemCount > 0 && (
            <Text style={styles.itemCount}>
              {itemCount} item{itemCount !== 1 ? "s" : ""}
            </Text>
          )}
        </View>
      </View>

      {/* Right: amount + status */}
      <View style={styles.right}>
        <Text style={styles.total}>
          {formatMoneyNGN(Number(order.total ?? 0))}
        </Text>
        <StatusBadge status={order.status} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  pressed: { backgroundColor: Colors.muted },
  image: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: Colors.muted,
    flexShrink: 0,
  },
  imagePlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 10,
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
    fontWeight: "600",
    color: Colors.foreground,
  },
  meta: {
    fontSize: 11,
    color: Colors.placeholder,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
  },
  orderNumber: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.subtle,
  },
  itemCount: {
    fontSize: 11,
    color: Colors.subtle,
  },
  right: {
    alignItems: "flex-end",
    gap: 6,
    flexShrink: 0,
  },
  total: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.foreground,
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
