import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { LatestPaymentRow } from "../types/commerce-analytics.type";
import { FormattedDate } from "@/shared/utils/format-date";
import { SkeletonMetricCard } from "@/shared/ui/skeleton";

const STATUS_STYLES: Record<string, { bg: string; color: string }> = {
  paid: { bg: "transparent", color: "#16a34a" },
  pending: { bg: "transparent", color: "#ca8a04" },
  failed: { bg: "transparent", color: "#dc2626" },
};

function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status?.toLowerCase()] ?? {
    bg: "transparent",
    color: "#6b7280",
  };
  return (
    <View style={[styles.badge, { backgroundColor: style.bg }]}>
      <Text style={[styles.badgeText, { color: style.color }]}>{status}</Text>
    </View>
  );
}

export function LatestPaymentsCard({
  rows,
  isLoading,
}: {
  rows?: LatestPaymentRow[] | null;
  isLoading?: boolean;
}) {
  const { fromMinor } = useFormatMoney();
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
      <Text style={styles.cardTitle}>Latest Payments</Text>
      {!data.length ? (
        <Text style={styles.empty}>No recent payments.</Text>
      ) : (
        data.map((p) => (
          <View key={p.id} style={styles.row}>
            <View style={styles.left}>
              <Text style={styles.method}>
                {p.method?.toUpperCase() ?? "—"}
              </Text>
              <StatusBadge status={p.status} />
            </View>
            <View style={styles.right}>
              <Text style={styles.amount}>
                {fromMinor(p.amountMinor ?? 0)}
              </Text>
              <Text style={styles.date}>
                {p.confirmedAt ? <FormattedDate date={p.confirmedAt} /> : "—"}
              </Text>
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
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f4f4f8",
  },
  left: { gap: 4 },
  right: { alignItems: "flex-end", gap: 2 },
  method: { fontSize: 11, fontWeight: "600", color: "#1a1a2e" },
  amount: { fontSize: 13, fontWeight: "600", color: "#1a1a2e" },
  date: { fontSize: 10, color: "#8888a0" },
  badge: { paddingHorizontal: 4, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: "600", textTransform: "capitalize" },
  empty: { fontSize: 13, color: "#8888a0" },
  skeleton: { height: 48, backgroundColor: "#f4f4f8", borderRadius: 10 },
});
