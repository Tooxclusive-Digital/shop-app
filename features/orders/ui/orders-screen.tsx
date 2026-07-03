import {
  View,
  Text,
  StyleSheet,
  Pressable,
  RefreshControl,
  SectionList,
} from "react-native";
import { useState, useMemo, useCallback } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useOrderPermissions } from "../hooks/use-order-permissions";
import { useGetOrders } from "../hooks/use-orders";
import { useOrderCountsForTabs } from "../hooks/use-order-counts";
import { FilterChips } from "@/shared/ui/filter-chips";
import { OrderRow } from "./order-row";
import { CreateManualOrderSheet } from "./create-manual-order-sheet";
import type { OrderTab } from "../constants/order-tabs";
import { ORDER_TAB_TO_STATUS } from "../constants/order-tabs";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { TabScreenHeader } from "@/shared/ui/tab-screen-header";
import type { Order } from "../types/order.type";
import { SkeletonList, SkeletonOrderRow } from "@/shared/ui/skeleton";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";

const TABS: { label: string; value: OrderTab }[] = [
  { label: "All", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "On hold", value: "on_hold" },
  { label: "Paid", value: "paid" },
  { label: "Lay-buy", value: "lay_buy" },
  { label: "Dispatching", value: "awaiting_dispatch" },
  { label: "Fulfilled", value: "fulfilled" },
  { label: "Refunded", value: "refunded" },
  { label: "Cancelled", value: "cancelled" },
];

const LIMIT = 50;

type Section = { title: string; data: Order[] };

function getSectionTitle(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  const startOfThisWeek = new Date(startOfToday);
  startOfThisWeek.setDate(startOfThisWeek.getDate() - startOfThisWeek.getDay());

  const startOfLastWeek = new Date(startOfThisWeek);
  startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);

  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  if (date >= startOfToday) return "Today";
  if (date >= startOfYesterday) return "Yesterday";
  if (date >= startOfThisWeek) return "This Week";
  if (date >= startOfLastWeek) return "Last Week";
  if (date >= startOfThisMonth) return "This Month";

  // Older — show month + year
  return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

function groupOrdersIntoSections(orders: Order[]): Section[] {
  const map = new Map<string, Order[]>();

  for (const order of orders) {
    if (!order.createdAt) continue;
    const title = getSectionTitle(order.createdAt);
    if (!map.has(title)) map.set(title, []);
    map.get(title)!.push(order);
  }

  // Preserve order: Today first, then Yesterday, etc.
  const sections: Section[] = [];
  map.forEach((data, title) => {
    sections.push({ title, data });
  });

  return sections;
}

export function OrdersScreen() {
  const tabBarHeight = useTabBarHeight();
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const { canCreateManual } = useOrderPermissions(permissions);

  const [tab, setTab] = useState<OrderTab>("all");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const counts = useOrderCountsForTabs(activeStoreId);
  const debouncedSearch = useDebounceValue(search, 400);

  const params = useMemo(
    () => ({
      limit: 50,
      offset: 0,
      storeId: activeStoreId,
      status: ORDER_TAB_TO_STATUS[tab],
      search:
        debouncedSearch.trim().length >= 3 ? debouncedSearch.trim() : undefined,
    }),
    [tab, activeStoreId, debouncedSearch],
  );

  const { data, isLoading, refetch } = useGetOrders(params);
  const rows = data?.rows ?? [];

  const sections = useMemo(() => groupOrdersIntoSections(rows), [rows]);

  const chips = TABS.map((t) => {
    const count =
      t.value === "all"
        ? counts.all
        : t.value === "draft"
          ? counts.draft
          : t.value === "on_hold"
            ? counts.onHold
            : t.value === "paid"
              ? counts.paid
              : t.value === "lay_buy"
                ? counts.layBuy
                : t.value === "awaiting_dispatch"
                  ? counts.awaitingDispatch
                  : t.value === "fulfilled"
                    ? counts.fulfilled
                    : t.value === "refunded"
                      ? counts.refunded
                      : t.value === "cancelled"
                        ? counts.cancelled
                        : 0;
    return { ...t, count };
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: Order }) => (
      <OrderRow
        order={item}
        onPress={() => router.push(`/(screens)/orders/${item.id}` as any)}
      />
    ),
    [],
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: Section }) => (
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{section.title}</Text>
        <Text style={styles.sectionCount}>
          {section.data.length} order{section.data.length !== 1 ? "s" : ""}
        </Text>
      </View>
    ),
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <TabScreenHeader
          title="Orders"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search orders..."
          onAction={canCreateManual ? () => setCreateOpen(true) : undefined}
        />

        <View style={styles.tabsWrapper}>
          <FilterChips chips={chips} value={tab} onChange={setTab} />
        </View>

        {isLoading ? (
          <SkeletonList count={8} RowComponent={SkeletonOrderRow} />
        ) : rows.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="receipt-outline" size={48} color={Colors.border} />
            <Text style={styles.emptyTitle}>No orders found</Text>
            <Text style={styles.emptySubtitle}>
              {search
                ? "Try a different search term"
                : "Orders will appear here"}
            </Text>
            {canCreateManual && !search && (
              <Pressable
                style={styles.createEmptyBtn}
                onPress={() => setCreateOpen(true)}
              >
                <Text style={styles.createEmptyBtnText}>
                  Create Manual Order
                </Text>
              </Pressable>
            )}
          </View>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            renderSectionHeader={renderSectionHeader}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Colors.primary}
              />
            }
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: tabBarHeight },
            ]}
            stickySectionHeadersEnabled
          />
        )}

        <CreateManualOrderSheet
          open={createOpen}
          onClose={() => setCreateOpen(false)}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.card },
  container: { flex: 1, backgroundColor: Colors.card },
  tabsWrapper: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    backgroundColor: Colors.card,
  },
  listContent: { paddingBottom: 40 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  sectionCount: {
    fontSize: 11,
    color: Colors.subtle,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.borderFaint,
  },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyBox: {
    flex: 1,
    paddingTop: 80,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 32,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: Colors.foreground },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.placeholder,
    textAlign: "center",
  },
  createEmptyBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  createEmptyBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  loadingMore: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
  },
  loadingMoreText: { fontSize: 13, color: Colors.placeholder },
  endRow: { paddingVertical: 20, alignItems: "center" },
  endText: { fontSize: 12, color: Colors.placeholder },
});
