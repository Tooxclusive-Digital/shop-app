import { View, Text, Pressable, StyleSheet, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { ProductListRow } from "../types/product.type";

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  active: { bg: Colors.paidBg, text: Colors.paidText },
  draft: { bg: Colors.muted, text: Colors.placeholder },
  archived: { bg: Colors.muted, text: Colors.placeholder },
};

const STATUS_LABELS: Record<string, string> = {
  active: "Published",
  draft: "Draft",
  archived: "Archived",
};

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
          <Ionicons name="cube-outline" size={22} color={Colors.placeholder} />
        )}
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>
          {product.name}
        </Text>
        <View style={styles.metaRow}>
          <View
            style={[styles.statusBadge, { backgroundColor: statusColor.bg }]}
          >
            <Text style={[styles.statusText, { color: statusColor.text }]}>
              {STATUS_LABELS[product.status] ?? product.status}
            </Text>
          </View>
          <Text style={styles.meta}>Stock: {product.stock ?? 0}</Text>
          {product.variantCount > 0 && (
            <Text style={styles.meta}>
              {product.variantCount} variant
              {product.variantCount !== 1 ? "s" : ""}
            </Text>
          )}
        </View>
        {product.price_html ? (
          <Text style={styles.price} numberOfLines={1}>
            {product.price_html
              .replace(/<[^>]+>/g, " ")
              .replace(/\s+/g, " ")
              .trim()}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  rowPressed: { backgroundColor: Colors.muted },
  thumb: {
    width: 48,
    height: 48,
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
  name: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  statusBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: "700" },
  meta: { fontSize: 11, color: Colors.placeholder },
  price: { fontSize: 12, color: Colors.foreground, fontWeight: "500" },
});
