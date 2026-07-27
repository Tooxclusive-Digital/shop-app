import {
  View,
  Text,
  Pressable,
  TextInput,
  StyleSheet,
  RefreshControl,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useState, useMemo, useCallback } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useOrderPermissions } from "../hooks/use-order-permissions";
import { useInfiniteOrders } from "../hooks/use-orders";
import { useOrderCountsForTabs } from "../hooks/use-order-counts";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { OrderRow } from "./order-row";
import { CreateManualOrderSheet } from "./create-manual-order-sheet";
import type { OrderTab } from "../constants/order-tabs";
import { ORDER_TAB_TO_STATUS } from "../constants/order-tabs";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import type { Order } from "../types/order.type";
import { SkeletonList, SkeletonOrderRow } from "@/shared/ui/skeleton";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorState } from "@/shared/ui/error-state";
import RunningIllustration from "@/assets/illustrations/running.svg";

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
      storeId: activeStoreId,
      status: ORDER_TAB_TO_STATUS[tab],
      search:
        debouncedSearch.trim().length >= 3 ? debouncedSearch.trim() : undefined,
    }),
    [tab, activeStoreId, debouncedSearch],
  );

  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteOrders(params);
  // De-dupe across pages — offset paging can hand back a row twice when
  // new rows shift the pages between fetches.
  const rows = useMemo(() => {
    const all = data?.pages.flatMap((p) => p.rows) ?? [];
    const seen = new Set<string>();
    return all.filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    });
  }, [data]);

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

  const renderSection = useCallback(
    ({ item: section }: { item: Section }) => (
      <View style={styles.listCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <Text style={styles.sectionCount}>
            {section.data.length} order{section.data.length !== 1 ? "s" : ""}
          </Text>
        </View>
        {section.data.map((order, index) => (
          <OrderRow
            key={order.id}
            order={order}
            onPress={() => router.push(`/(screens)/orders/${order.id}` as any)}
            showDivider={index > 0}
          />
        ))}
      </View>
    ),
    [],
  );

  const contentWidth = useContentWidth();


  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.container, contentWidth]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Orders</Text>
          {canCreateManual && (
            <Pressable
              style={styles.headerAddBtn}
              onPress={() => setCreateOpen(true)}
            >
              <Feather name="plus" size={20} color="#fff" />
            </Pressable>
          )}
        </View>

        <View style={styles.tabsWrapper}>
          <SegmentedTabs tabs={chips} value={tab} onChange={setTab} scrollable />
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color={Colors.placeholder} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search orders..."
              placeholderTextColor={Colors.placeholder}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} hitSlop={8}>
                <Feather name="x-circle" size={16} color={Colors.placeholder} />
              </Pressable>
            )}
          </View>
        </View>

        {isLoading ? (
          <SkeletonList count={8} RowComponent={SkeletonOrderRow} />
        ) : isError ? (
          <ErrorState
            title="Couldn't load orders"
            description="Check your connection and try again."
            onRetry={refetch}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            illustration={RunningIllustration}
            title="No orders found"
            description={
              search ? "Try a different search term" : "Orders will appear here"
            }
            primaryAction={
              canCreateManual && !search
                ? {
                    label: "Create Manual Order",
                    onPress: () => setCreateOpen(true),
                  }
                : undefined
            }
          />
        ) : (
          <FlatList
            data={sections}
            keyExtractor={(section) => section.title}
            renderItem={renderSection}
            ItemSeparatorComponent={() => <View style={styles.sectionGap} />}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Colors.primary}
              />
            }
            showsVerticalScrollIndicator={false}
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) fetchNextPage();
            }}
            onEndReachedThreshold={0.5}
            ListFooterComponent={
              isFetchingNextPage ? (
                <ActivityIndicator
                  style={{ paddingVertical: 16 }}
                  color={Colors.primary}
                />
              ) : null
            }
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: tabBarHeight + 20 },
            ]}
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
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  headerTitle: { fontSize: 22, fontWeight: "700", color: Colors.foreground },
  headerAddBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  searchRow: { paddingHorizontal: 16, paddingBottom: 10 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  tabsWrapper: { paddingTop: 10, paddingBottom: 12, paddingHorizontal: 16 },
  listContent: { paddingTop: 4 },
  sectionGap: { height: 14 },
  listCard: {
    marginHorizontal: 16,
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    overflow: "hidden",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: Colors.card,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
  },
  sectionCount: {
    fontSize: 11,
    color: Colors.subtle,
  },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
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
