import {
  View,
  Text,
  Pressable,
  StyleSheet,
  RefreshControl,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useState, useMemo, useCallback } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useOrderPermissions } from "../hooks/use-order-permissions";
import { useInfiniteOrders } from "../hooks/use-orders";
import { useOrderCountsForTabs } from "../hooks/use-order-counts";
import { FilterTabs } from "@/shared/ui/filter-tabs";
import { SearchField } from "@/shared/ui/search-field";
import { DayHeading, dayGroupTitle } from "@/shared/ui/day-heading";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { OrderRow } from "./order-row";
import { ManageSalesSheet } from "./manage-sales-sheet";
import type { OrderTab } from "../constants/order-tabs";
import { ORDER_TAB_TO_STATUS } from "../constants/order-tabs";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { useContentWidth } from "@/shared/ui/content-container";
import type { Order } from "../types/order.type";
import { SkeletonList, SkeletonOrderRow } from "@/shared/ui/skeleton";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorState } from "@/shared/ui/error-state";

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

function groupOrdersIntoSections(orders: Order[]): Section[] {
  const map = new Map<string, Order[]>();

  for (const order of orders) {
    if (!order.createdAt) continue;
    const title = dayGroupTitle(order.createdAt);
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

  // Home's "Needs you" rows open a filter: /orders?tab=on_hold. The tab
  // stays mounted, so a new param switches the filter during render.
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  const paramTab = TABS.find((t) => t.value === tabParam)?.value;
  const [tab, setTab] = useState<OrderTab>(paramTab ?? "all");
  const [seenParam, setSeenParam] = useState(tabParam);
  if (tabParam !== seenParam) {
    setSeenParam(tabParam);
    if (paramTab) setTab(paramTab);
  }
  const { money } = useFormatMoney();
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);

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
    error,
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

  // Each day's heading carries what that day's orders add up to (only
  // when they share a currency; a mixed day shows the count instead).
  const renderSection = useCallback(
    ({ item: section }: { item: Section }) => {
      const currencies = new Set(section.data.map((o) => o.currency));
      const total =
        currencies.size === 1
          ? money(
              section.data.reduce((sum, o) => sum + Number(o.total ?? 0), 0),
              section.data[0].currency,
            )
          : `${section.data.length} orders`;
      return (
        <View>
          <DayHeading title={section.title} total={total} />
          {section.data.map((order, index) => (
            <OrderRow
              key={order.id}
              order={order}
              onPress={() =>
                router.push(`/(screens)/orders/${order.id}` as any)
              }
              last={index === section.data.length - 1}
            />
          ))}
        </View>
      );
    },
    [money],
  );

  const contentWidth = useContentWidth();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.container, contentWidth]}>
        <View style={styles.titleRow}>
          <Text style={styles.title} accessibilityRole="header">
            Orders
          </Text>
          <View style={styles.titleActions}>
            <Pressable
              style={styles.iconBtn}
              onPress={() => setManageOpen(true)}
              hitSlop={8}
              accessibilityLabel="Sales settings"
            >
              <Feather name="settings" size={20} color={Colors.foreground} />
            </Pressable>
            {canCreateManual && (
              <Pressable
                style={({ pressed }) => [styles.newBtn, pressed && styles.pressed]}
                onPress={() => router.push("/(screens)/orders/new" as any)}
                accessibilityRole="button"
                accessibilityLabel="New order"
              >
                <Feather name="plus" size={16} color="#fff" />
                <Text style={styles.newBtnText}>New</Text>
              </Pressable>
            )}
          </View>
        </View>

        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Search orders"
          style={styles.search}
        />

        <FilterTabs tabs={chips} value={tab} onChange={setTab} />

        {isLoading ? (
          <SkeletonList count={8} RowComponent={SkeletonOrderRow} />
        ) : isError ? (
          <ErrorState
            title="Couldn't load orders"
            description="Check your connection and try again."
            onRetry={refetch}
            error={error}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon="shopping-cart"
            title="No orders found"
            description={
              search ? "Try a different search term" : "Orders will appear here"
            }
            primaryAction={
              canCreateManual && !search
                ? {
                    label: "Create Manual Order",
                    onPress: () => router.push("/(screens)/orders/new" as any),
                  }
                : undefined
            }
          />
        ) : (
          <FlatList
            data={sections}
            keyExtractor={(section) => section.title}
            renderItem={renderSection}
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

        <ManageSalesSheet open={manageOpen} onClose={() => setManageOpen(false)} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: Colors.foreground,
  },
  titleActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  newBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: Colors.primary,
  },
  newBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  pressed: { opacity: 0.8 },
  search: { marginHorizontal: 16, marginTop: 12, marginBottom: 4 },
  listContent: { paddingHorizontal: 16 },
});
