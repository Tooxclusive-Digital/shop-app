// features/pos/ui/pos-today-screen.tsx
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from "react-native";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Colors } from "@/shared/constants/colors";
import { Ionicons } from "@expo/vector-icons";

export function POSTodayScreen() {
  const { activeStoreId } = useStoreScope();
  const axios = useAxiosAuth();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { data, isRefetching, refetch } = useQuery({
    queryKey: ["pos", "today", activeStoreId],
    queryFn: async () => {
      const res = await axios.get("/api/orders", {
        params: {
          storeId: activeStoreId,
          channel: "pos",
          fromDate: today.toISOString(),
          limit: 200,
        },
      });
      return (res.data.data ?? res.data)?.rows ?? [];
    },
  });

  const orders = (data ?? []) as any[];

  // Calculate totals from orders
  const paidOrders = orders.filter((o) => o.status === "paid");
  const getOrderTotal = (o: any) => {
    if (o.totalMinor && Number(o.totalMinor) > 0) return Number(o.totalMinor);
    if (o.total && Number(o.total) > 0) return Number(o.total) * 100; // major → minor
    return 0;
  };

  const totalSales = paidOrders.reduce((sum, o) => sum + getOrderTotal(o), 0);
  const totalOrders = paidOrders.length;

  // Payment method breakdown from payments
  // Since we don't have payment method on the order list,
  // show order count and total for now
  const pendingOrders = orders.filter((o) => o.status === "pending_payment");
  const cancelledOrders = orders.filter((o) => o.status === "cancelled");

  const formatMoney = (minor: number) =>
    `₦${(minor / 100).toLocaleString("en-NG", { minimumFractionDigits: 0 })}`;

  const dateLabel = today.toLocaleDateString("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
      }
    >
      <View style={styles.dateHeader}>
        <Ionicons
          name="calendar-outline"
          size={16}
          color={Colors.placeholder}
        />
        <Text style={styles.dateLabel}>{dateLabel}</Text>
      </View>

      {/* Main total */}
      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>Total Sales</Text>
        <Text style={styles.heroAmount}>{formatMoney(totalSales)}</Text>
        <Text style={styles.heroSubtext}>
          {totalOrders} completed sale{totalOrders !== 1 ? "s" : ""}
        </Text>
      </View>

      {/* Status breakdown */}
      <Text style={styles.sectionLabel}>Breakdown</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <View
            style={[styles.statIcon, { backgroundColor: Colors.primaryLight }]}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={20}
              color={Colors.primary}
            />
          </View>
          <Text style={styles.statValue}>{totalOrders}</Text>
          <Text style={styles.statLabel}>Completed</Text>
          <Text style={styles.statAmount}>{formatMoney(totalSales)}</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: "#FEF3C7" }]}>
            <Ionicons name="time-outline" size={20} color="#D97706" />
          </View>
          <Text style={styles.statValue}>{pendingOrders.length}</Text>
          <Text style={styles.statLabel}>Pending</Text>
          <Text style={styles.statAmount}>
            {formatMoney(
              pendingOrders.reduce(
                (sum, o) => sum + Number(o.totalMinor ?? 0),
                0,
              ),
            )}
          </Text>
        </View>

        <View style={styles.statCard}>
          <View
            style={[styles.statIcon, { backgroundColor: Colors.errorLight }]}
          >
            <Ionicons
              name="close-circle-outline"
              size={20}
              color={Colors.error}
            />
          </View>
          <Text style={styles.statValue}>{cancelledOrders.length}</Text>
          <Text style={styles.statLabel}>Cancelled</Text>
          <Text style={styles.statAmount}>—</Text>
        </View>
      </View>

      {/* All orders total */}
      <Text style={styles.sectionLabel}>All activity today</Text>
      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Total orders</Text>
          <Text style={styles.summaryValue}>{orders.length}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Completed</Text>
          <Text style={[styles.summaryValue, { color: Colors.primary }]}>
            {totalOrders}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Pending payment</Text>
          <Text style={[styles.summaryValue, { color: "#D97706" }]}>
            {pendingOrders.length}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Cancelled</Text>
          <Text style={[styles.summaryValue, { color: Colors.error }]}>
            {cancelledOrders.length}
          </Text>
        </View>
      </View>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  dateHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  dateLabel: { fontSize: 13, color: Colors.placeholder },
  heroCard: {
    margin: 16,
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    gap: 4,
  },
  heroLabel: {
    fontSize: 13,
    color: "rgba(255,255,255,0.7)",
    fontWeight: "500",
  },
  heroAmount: { fontSize: 32, fontWeight: "700", color: "#fff" },
  heroSubtext: { fontSize: 13, color: "rgba(255,255,255,0.7)" },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    marginBottom: 10,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 12,
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  statValue: { fontSize: 20, fontWeight: "700", color: Colors.foreground },
  statLabel: { fontSize: 11, color: Colors.placeholder, fontWeight: "500" },
  statAmount: { fontSize: 11, color: Colors.placeholder },
  summaryCard: {
    marginHorizontal: 16,
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    overflow: "hidden",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  summaryLabel: { fontSize: 14, color: Colors.foreground },
  summaryValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  divider: { height: 1, backgroundColor: Colors.borderFaint },
});
