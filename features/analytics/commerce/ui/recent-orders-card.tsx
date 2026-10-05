import { View, Text, Image, StyleSheet, ScrollView } from "react-native";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { RecentOrderRow } from "../types/commerce-analytics.type";
import { FormattedDate } from "@/shared/utils/format-date";
import { SkeletonMetricCard } from "@/shared/ui/skeleton";
import { Colors } from "@/shared/constants/colors";

const STATUS_STYLES: Record<string, { bg: string; color: string }> = {
  paid: { bg: "transparent", color: "#16a34a" },
  completed: { bg: "transparent", color: "#16a34a" },
  fulfilled: { bg: "transparent", color: "#ca8a04" },
  cancelled: { bg: "transparent", color: "#dc2626" },
  canceled: { bg: "transparent", color: "#dc2626" },
  pending: { bg: "transparent", color: "#6b7280" },
  pending_payment: { bg: "transparent", color: "#6b7280" },
  awaiting_dispatch: { bg: "transparent", color: "#ca8a04" },
};

function StatusBadge({ status }: { status: string }) {
  const s = status?.toLowerCase() ?? "";
  const style = STATUS_STYLES[s] ?? { bg: "transparent", color: "#6b7280" };
  return (
    <View style={[styles.badge, { backgroundColor: style.bg }]}>
      <Text style={[styles.badgeText, { color: style.color }]}>
        {s.replace(/_/g, " ")}
      </Text>
    </View>
  );
}

export function RecentOrdersCard({
  rows,
  isLoading,
}: {
  rows?: RecentOrderRow[] | null;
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
      <Text style={styles.cardTitle}>Recent Orders</Text>
      {!data.length ? (
        <Text style={styles.empty}>No recent orders.</Text>
      ) : (
        data.map((o) => {
          const items = o.itemsPreview ?? [];
          const when = o.paidAt ?? o.createdAt;
          return (
            <View key={o.id} style={styles.orderRow}>
              {/* Images */}
              <View style={styles.imagesRow}>
                {items
                  .slice(0, 3)
                  .map((it, idx) =>
                    it.imageUrl ? (
                      <Image
                        key={idx}
                        source={{ uri: it.imageUrl }}
                        style={[
                          styles.itemImage,
                          { marginLeft: idx > 0 ? -8 : 0 },
                        ]}
                      />
                    ) : (
                      <View
                        key={idx}
                        style={[
                          styles.itemImagePlaceholder,
                          { marginLeft: idx > 0 ? -8 : 0 },
                        ]}
                      />
                    ),
                  )}
              </View>

              {/* Info */}
              <View style={styles.orderInfo}>
                <Text style={styles.orderNumber}>{o.orderNumber}</Text>
                {items[0] && (
                  <Text style={styles.orderItem} numberOfLines={1}>
                    {items[0].productName}
                    {items.length > 1 ? ` +${items.length - 1} more` : ""}
                  </Text>
                )}
              </View>

              {/* Right */}
              <View style={styles.orderRight}>
                <StatusBadge status={o.status} />
                <Text style={styles.orderTotal}>
                  {money(o.totalMinor ?? 0)}
                </Text>
                <Text style={styles.orderDate}>
                  {when ? <FormattedDate date={when} /> : "—"}
                </Text>
              </View>
            </View>
          );
        })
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
  orderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f4f4f8",
  },
  imagesRow: { flexDirection: "row" },
  itemImage: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: "#fff",
  },
  itemImagePlaceholder: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#f4f4f8",
    borderWidth: 1.5,
    borderColor: "#fff",
  },
  orderInfo: { flex: 1, minWidth: 0 },
  orderNumber: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.primary,
  },
  orderItem: {
    fontSize: 11,
    color: "#8888a0",
    marginTop: 2,
  },
  orderRight: { alignItems: "flex-end", gap: 2 },
  orderTotal: { fontSize: 12, fontWeight: "600", color: "#1a1a2e" },
  orderDate: { fontSize: 10, color: "#8888a0" },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: { fontSize: 10, fontWeight: "600", textTransform: "capitalize" },
  empty: { fontSize: 13, color: "#8888a0" },
  skeleton: {
    height: 52,
    backgroundColor: "#f4f4f8",
    borderRadius: 10,
  },
});
