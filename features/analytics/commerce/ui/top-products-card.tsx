import { View, Text, Image, StyleSheet, ScrollView } from "react-native";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { TopProductRow } from "../types/commerce-analytics.type";
import { SkeletonMetricCard } from "@/shared/ui/skeleton";

export function TopProductsCard({
  rows,
  isLoading,
}: {
  rows?: TopProductRow[] | null;
  isLoading?: boolean;
}) {
  const { money } = useFormatMoney();
  if (isLoading) {
    return (
      <ScrollView
        horizontal
        contentContainerStyle={{ gap: 10, paddingHorizontal: 16 }}
      >
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonMetricCard key={i} />
        ))}
      </ScrollView>
    );
  }

  const data = rows ?? [];

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Top Products</Text>
      {!data.length ? (
        <Text style={styles.empty}>No product data.</Text>
      ) : (
        data.map((p, i) => (
          <View key={`${p.productId}-${i}`} style={styles.row}>
            {/* Rank */}
            <Text style={styles.rank}>{i + 1}</Text>

            {/* Image */}
            {p.imageUrl ? (
              <Image source={{ uri: p.imageUrl }} style={styles.image} />
            ) : (
              <View style={styles.imagePlaceholder} />
            )}

            {/* Info */}
            <View style={styles.info}>
              <Text style={styles.name} numberOfLines={1}>
                {p.productName ?? p.name ?? "—"}
              </Text>
              {p.variantTitle && (
                <Text style={styles.variant} numberOfLines={1}>
                  {p.variantTitle}
                </Text>
              )}
            </View>

            {/* Right */}
            <View style={styles.right}>
              <Text style={styles.revenue}>
                {money(p.revenueMinor)}
              </Text>
              <Text style={styles.units}>{p.quantity} units</Text>
            </View>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 12,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e2ef",
    padding: 12,
    gap: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1a1a2e",
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#f4f4f8",
  },
  rank: {
    fontSize: 13,
    fontWeight: "600",
    color: "#8888a0",
    width: 16,
    textAlign: "center",
  },
  image: { width: 36, height: 36, borderRadius: 8 },
  imagePlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: "#f4f4f8",
  },
  info: { flex: 1, minWidth: 0 },
  name: { fontSize: 13, fontWeight: "600", color: "#1a1a2e" },
  variant: { fontSize: 11, color: "#8888a0", marginTop: 1 },
  right: { alignItems: "flex-end" },
  revenue: { fontSize: 13, fontWeight: "600", color: "#1a1a2e" },
  units: { fontSize: 10, color: "#8888a0" },
  empty: { fontSize: 13, color: "#8888a0" },
  skeleton: { height: 52, backgroundColor: "#f4f4f8", borderRadius: 10 },
});
