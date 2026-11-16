import { View, Text, Pressable, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { StatusDot } from "@/shared/ui/status-dot";
import { STATUS_LABEL, type ProductListRow } from "../types/product.type";
import { Thumb } from "@/shared/ui/thumb";

function priceLabel(
  product: ProductListRow,
  money: (value: unknown, currency?: string | null) => string,
): string {
  const { minPrice, maxPrice } = product;
  if (minPrice == null) return "—";
  if (maxPrice == null || maxPrice === minPrice) return money(minPrice);
  // A full range doesn't fit beside the name on a phone.
  return `From ${money(minPrice)}`;
}

const STATUS_COLOR: Record<string, string> = {
  active: Colors.success,
  draft: Colors.cancelledText,
  archived: Colors.placeholder,
};

type Props = {
  product: ProductListRow;
  onPress: () => void;
  /** The status under the price, when the list mixes statuses (All). */
  showStatus?: boolean;
  last?: boolean;
};

/**
 * One product as a ledger row (redesign, 2026-11-06): its photo, name,
 * then stock and variants as text; the price on the right, with its
 * status under it when the list mixes statuses. A product with no photo
 * keeps the photo's space, plain, so the names line up.
 */
export function ProductRow({ product, onPress, showStatus, last }: Props) {
  const { money } = useFormatMoney();
  // A bundle holds no stock and has no price of its own: both come from
  // the components picked for it. Said so, as in admin, rather than "Out of
  // stock" and a dash.
  const isBundle = product.productType === "bundle";
  const stock = product.stock ?? 0;
  const variants =
    product.variantCount > 0
      ? `${product.variantCount} variant${product.variantCount !== 1 ? "s" : ""}`
      : null;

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
      <Thumb uri={product.imageUrl} />

      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>
          {product.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {isBundle ? (
            "Bundle · priced per component"
          ) : (
            <>
              <Text style={stock <= 0 && styles.out}>
                {stock <= 0 ? "Out of stock" : `${stock} in stock`}
              </Text>
              {variants ? ` · ${variants}` : ""}
            </>
          )}
        </Text>
      </View>

      <View style={styles.right}>
        {!isBundle && (
          <Text style={styles.price} numberOfLines={1}>
            {priceLabel(product, money)}
          </Text>
        )}
        {showStatus && (
          <StatusDot
            label={STATUS_LABEL[product.status] ?? product.status}
            color={STATUS_COLOR[product.status] ?? Colors.placeholder}
          />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  pressed: { opacity: 0.6 },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    overflow: "hidden",
    flexShrink: 0,
  },
  thumbImg: { width: "100%", height: "100%" },
  content: { flex: 1, minWidth: 0, gap: 3 },
  name: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  meta: { fontSize: 13, color: Colors.foregroundMuted },
  out: { color: Colors.error },
  right: { alignItems: "flex-end", gap: 3, flexShrink: 0, maxWidth: "42%" },
  price: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
});
