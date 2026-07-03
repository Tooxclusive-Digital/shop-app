import { View, Text, Pressable, StyleSheet, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { CartItem } from "./pos-checkout-screen";

type Props = {
  item: CartItem;
  onIncrease: () => void;
  onDecrease: () => void;
  onRemove: () => void;
  formatMoney: (n: number) => string;
};

export function POSCartItem({
  item,
  onIncrease,
  onDecrease,
  onRemove,
  formatMoney,
}: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.thumb}>
        {item.imageUrl ? (
          <Image
            source={{ uri: item.imageUrl }}
            style={styles.thumbImg}
            resizeMode="cover"
          />
        ) : (
          <Ionicons
            name={item.type === "custom" ? "create-outline" : "cube-outline"}
            size={20}
            color={item.type === "custom" ? Colors.primary : Colors.border}
          />
        )}
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        {item.variantTitle && (
          <Text style={styles.variant} numberOfLines={1}>
            {item.variantTitle}
          </Text>
        )}
        {item.type === "custom" && (
          <Text style={styles.customBadge}>Custom item</Text>
        )}
        <Text style={styles.unitPrice}>
          {formatMoney(item.unitPrice)}
          {item.type === "variant" ? " (excl. VAT)" : ""}
        </Text>
      </View>

      <View style={styles.qtyRow}>
        <Pressable style={styles.qtyBtn} onPress={onDecrease} hitSlop={4}>
          <Ionicons name="remove" size={16} color={Colors.foreground} />
        </Pressable>
        <Text style={styles.qty}>{item.quantity}</Text>
        <Pressable style={styles.qtyBtn} onPress={onIncrease} hitSlop={4}>
          <Ionicons name="add" size={16} color={Colors.foreground} />
        </Pressable>
      </View>

      <Text style={styles.lineTotal}>
        {formatMoney(item.unitPrice * item.quantity)}
      </Text>

      <Pressable onPress={onRemove} hitSlop={8}>
        <Ionicons name="trash-outline" size={16} color={Colors.placeholder} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    backgroundColor: Colors.card,
    gap: 10,
  },
  thumb: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    flexShrink: 0,
  },
  thumbImg: { width: "100%", height: "100%" },
  info: { flex: 1 },
  name: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  variant: { fontSize: 11, color: Colors.placeholder },
  customBadge: { fontSize: 10, color: Colors.primary, fontWeight: "600" },
  unitPrice: { fontSize: 11, color: Colors.placeholder },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  qty: {
    fontSize: 14,
    fontWeight: "600",
    minWidth: 20,
    textAlign: "center",
    color: Colors.foreground,
  },
  lineTotal: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.foreground,
    minWidth: 80,
    textAlign: "right",
  },
});
