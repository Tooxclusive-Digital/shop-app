import { View, Text, Pressable, StyleSheet, Image } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { formatMoneyNGN } from "@/shared/utils/format-naira";
import type { ProductListRow } from "../types/product.type";

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  active: { bg: "transparent", text: Colors.paidText },
  draft: { bg: "transparent", text: Colors.placeholder },
  archived: { bg: "transparent", text: Colors.placeholder },
};

const STATUS_LABELS: Record<string, string> = {
  active: "Published",
  draft: "Draft",
  archived: "Archived",
};

function priceLabel(product: ProductListRow): string {
  const { minPrice, maxPrice } = product;
  if (minPrice == null) return "—";
  if (maxPrice == null || maxPrice === minPrice)
    return formatMoneyNGN(minPrice);
  return `${formatMoneyNGN(minPrice)} – ${formatMoneyNGN(maxPrice)}`;
}

const NAME_MAX_LENGTH = 34;

function truncateName(name: string): string {
  return name.length > NAME_MAX_LENGTH
    ? `${name.slice(0, NAME_MAX_LENGTH).trimEnd()}…`
    : name;
}

type Props = {
  product: ProductListRow;
  onPress: () => void;
};

export function ProductRow({ product, onPress }: Props) {
  const statusColor = STATUS_COLORS[product.status] ?? STATUS_COLORS.draft;

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onPress}
    >
      {/* Image */}
      <View style={styles.thumb}>
        {product.imageUrl ? (
          <Image source={{ uri: product.imageUrl }} style={styles.thumbImg} />
        ) : (
          <Feather name="box" size={18} color={Colors.placeholder} />
        )}
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Status first */}
        <View style={[styles.statusBadge, { backgroundColor: statusColor.bg }]}>
          <Text style={[styles.statusText, { color: statusColor.text }]}>
            {STATUS_LABELS[product.status] ?? product.status}
          </Text>
        </View>

        {/* Name */}
        <Text style={styles.name} numberOfLines={1}>
          {truncateName(product.name)}
        </Text>

        {/* Price alongside stock + variant count */}
        <View style={styles.metaRow}>
          <Text style={styles.price} numberOfLines={1}>
            {priceLabel(product)}
          </Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.meta}>Stock: {product.stock ?? 0}</Text>
          {product.variantCount > 0 && (
            <>
              <Text style={styles.metaDot}>·</Text>
              <Text style={styles.meta}>
                {product.variantCount} variant
                {product.variantCount !== 1 ? "s" : ""}
              </Text>
            </>
          )}
        </View>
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
    gap: 10,
  },
  rowPressed: { backgroundColor: Colors.muted },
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
  content: { flex: 1, gap: 4 },
  statusBadge: {
    alignSelf: "flex-start",
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusText: { fontSize: 10, fontWeight: "700" },
  name: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  price: { fontSize: 12, color: Colors.foregroundMuted, fontWeight: "600" },
  meta: { fontSize: 12, color: Colors.foregroundMuted },
  metaDot: { fontSize: 11, color: Colors.subtle },
});
