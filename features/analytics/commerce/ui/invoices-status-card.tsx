import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";
import { useFormatMoney } from "@/shared/hooks/use-format-money";

type InvoiceStatusBucket = { count: number; outstandingBalanceMinor: number };

type InvoiceSummary = {
  unpaid: InvoiceStatusBucket;
  byStatus: Record<string, InvoiceStatusBucket>;
};

const LEGEND: { key: string; label: string; color: string }[] = [
  { key: "paid", label: "Paid", color: "#00c875" },
  { key: "issued", label: "Issued", color: "#fdab3d" },
  { key: "partially_paid", label: "Partially paid", color: "#0050a3" },
];

// No chart library exists in this app yet, so this is a plain horizontal
// stacked bar built from Views rather than pulling one in for a single
// card. Mirrors admin web's InvoicesStatusChart in content, not pixels.
export function InvoicesStatusCard({
  summary,
  isLoading,
}: {
  summary?: InvoiceSummary;
  isLoading?: boolean;
}) {
  const { compact } = useFormatMoney();
  if (isLoading) {
    return <View style={[styles.skeleton, styles.wrap]} />;
  }

  const counts = LEGEND.map((l) => summary?.byStatus?.[l.key]?.count ?? 0);
  const total = counts.reduce((a, b) => a + b, 0);
  const totalOutstanding = summary?.unpaid?.outstandingBalanceMinor ?? 0;

  // No invoices at all: render nothing rather than a card announcing that
  // there's nothing to see.
  if (total === 0) return null;

  return (
    <Card style={[styles.card, styles.wrap]}>
      <View style={styles.header}>
        <Text style={styles.title}>Invoices</Text>
        <Text style={styles.subtitle}>
          {compact(totalOutstanding / 100)} owed to you
        </Text>
      </View>

      <>
        <Pressable
          style={styles.bar}
          onPress={() => router.push("/(screens)/invoices" as any)}
        >
          {LEGEND.map((l, i) =>
            counts[i] > 0 ? (
              <View
                key={l.key}
                style={{
                  flex: counts[i],
                  backgroundColor: l.color,
                }}
              />
            ) : null,
          )}
        </Pressable>

        <View style={styles.legendRow}>
          {LEGEND.map((l, i) => (
            <Pressable
              key={l.key}
              style={styles.legendItem}
              onPress={() => router.push("/(screens)/invoices" as any)}
            >
              <View style={[styles.dot, { backgroundColor: l.color }]} />
              <Text style={styles.legendText}>
                {l.label} ({counts[i]})
              </Text>
            </Pressable>
          ))}
        </View>
      </>
    </Card>
  );
}

const styles = StyleSheet.create({
  // Matches SalesCards/WebsiteOverviewCards: the screen's ScrollView has no
  // horizontal padding of its own, so every section insets itself by 16.
  wrap: { marginHorizontal: 16 },
  skeleton: {
    height: 180,
    borderRadius: 14,
    backgroundColor: Colors.muted,
  },
  card: { gap: 14 },
  header: { gap: 2 },
  title: { fontSize: 15, fontWeight: "500", color: Colors.foreground },
  subtitle: { fontSize: 12, color: Colors.placeholder },
  bar: {
    flexDirection: "row",
    height: 12,
    borderRadius: 6,
    overflow: "hidden",
    backgroundColor: Colors.muted,
  },
  legendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "center",
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 12, color: Colors.placeholder },
});
