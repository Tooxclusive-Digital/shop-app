import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useGetInventoryOverview } from "../hooks/use-inventory";

const MAX_ROWS = 5;

export function LowStockStrip() {
  const { activeStoreId } = useStoreScope();
  const { data: rows = [] } = useGetInventoryOverview(
    activeStoreId ? { storeId: activeStoreId, limit: 200 } : null,
  );

  const lowStockRows = rows.filter((r) => r.lowStock).slice(0, MAX_ROWS);

  if (!lowStockRows.length) return null;

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <Text style={styles.title}>Low Stock</Text>
        <Pressable onPress={() => router.push("/(screens)/inventory" as any)}>
          <Text style={styles.viewAll}>View all</Text>
        </Pressable>
      </View>

      <Card style={styles.card}>
        {lowStockRows.map((r, i) => (
          <View
            key={`${r.productId}-${r.variantId}`}
            style={[styles.row, i > 0 && styles.rowBorder]}
          >
            <View style={styles.iconBadge}>
              <Feather name="alert-triangle" size={13} color={Colors.warning} />
            </View>
            <View style={styles.info}>
              <Text style={styles.productName} numberOfLines={1}>
                {r.productName}
              </Text>
              {!!r.variantTitle && (
                <Text style={styles.variantTitle} numberOfLines={1}>
                  {r.variantTitle}
                </Text>
              )}
            </View>
            <Text style={styles.stock}>{r.inStock} left</Text>
          </View>
        ))}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foregroundMuted,
  },
  viewAll: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.primary,
  },
  card: {
    marginHorizontal: 16,
    padding: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  iconBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.warningLight,
    alignItems: "center",
    justifyContent: "center",
  },
  info: { flex: 1, minWidth: 0 },
  productName: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  variantTitle: {
    fontSize: 11,
    color: Colors.foregroundMuted,
    marginTop: 1,
  },
  stock: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.warning,
  },
});
