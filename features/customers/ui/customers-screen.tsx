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
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  useInfiniteCustomers,
  useCustomerCounts,
} from "../hooks/use-customers";
import { CustomerRow } from "./customer-row";
import { CreateCustomerSheet } from "./create-customer-sheet";
import { Colors } from "@/shared/constants/colors";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useCustomerPermissions } from "../hooks/use-customer-permissions";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { RowCard } from "@/shared/ui/row-card";
import { ListScreenHeader } from "@/shared/ui/list-screen-header";
import { WashHeader } from "@/shared/ui/wash-header";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
import LovingIllustration from "@/assets/illustrations/loving.svg";

type CustomerTab = "all" | "customer" | "subscriber";

type Props = {
  /**
   * "tab" (default) is the bottom-tab presentation: hamburger + inline
   * search via ListScreenHeader. "screen" is for the standalone push at
   * /(screens)/customers (reached from the drawer when Calendar has taken
   * the tab slot) — a back chevron via WashHeader, matching how every
   * other pushed screen in the app looks, instead of borrowing tab chrome
   * it isn't actually inside.
   */
  variant?: "tab" | "screen";
};

export function CustomersScreen({ variant = "tab" }: Props) {
  const tabBarHeight = useTabBarHeight();
  const { activeStoreId } = useStoreScope();
  const [tab, setTab] = useState<CustomerTab>("all");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const { permissions } = useAuthPermissions();
  const { canUpdate } = useCustomerPermissions(permissions);
  const [refreshing, setRefreshing] = useState(false);

  const debouncedSearch = useDebounceValue(search, 400);

  const params = useMemo(
    () => ({
      storeId: activeStoreId,
      search: debouncedSearch.trim() || undefined,
      type: tab,
    }),
    [activeStoreId, debouncedSearch, tab],
  );

  const {
    data,
    isLoading,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteCustomers(params);
  // De-dupe across pages: offset paging can hand back a row twice when new
  // rows shift the pages between fetches, and the "all" tab unions two
  // tables whose ids could collide — key on entityType + id.
  const customers = useMemo(() => {
    const rows = data?.pages.flatMap((p) => p.rows) ?? [];
    const seen = new Set<string>();
    return rows.filter((r) => {
      const key = `${r.entityType ?? "customer"}-${r.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [data]);

  const counts = useCustomerCounts({
    storeId: activeStoreId,
    search: debouncedSearch.trim() || undefined,
  });

  const chips = useMemo(
    () => [
      { label: "All", value: "all" as CustomerTab, count: counts.all },
      {
        label: "Customers",
        value: "customer" as CustomerTab,
        count: counts.customers,
      },
      {
        label: "Subscribers",
        value: "subscriber" as CustomerTab,
        count: counts.subscribers,
      },
    ],
    [counts.all, counts.customers, counts.subscribers],
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const contentWidth = useContentWidth();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.container, contentWidth]}>
        {variant === "screen" ? (
          <WashHeader
            title="Customers"
            search={{
              value: search,
              onChange: setSearch,
              placeholder: "Search by name, email, phone...",
            }}
            right={
              canUpdate ? (
                <Pressable
                  style={styles.washAddBtn}
                  onPress={() => setCreateOpen(true)}
                >
                  <Feather name="plus" size={20} color="#fff" />
                </Pressable>
              ) : undefined
            }
          />
        ) : (
          <ListScreenHeader
            title="Customers"
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search by name, email, phone..."
            onAdd={canUpdate ? () => setCreateOpen(true) : undefined}
          />
        )}

        <View style={styles.tabsWrapper}>
          <SegmentedTabs tabs={chips} value={tab} onChange={setTab} />
        </View>

        <FlatList
          data={isLoading ? [] : customers}
          keyExtractor={(item) => `${item.entityType ?? "customer"}-${item.id}`}
          renderItem={({ item }) => (
            <RowCard>
              <CustomerRow
                customer={item}
                onPress={() => {
                  if (item.entityType === "subscriber") return;
                  router.push(`/(screens)/customers/${item.id}` as any);
                }}
              />
            </RowCard>
          )}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
          contentContainerStyle={
            customers.length === 0 && !isLoading
              ? styles.emptyContainer
              : [styles.listContent, { paddingBottom: tabBarHeight }]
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
          ListEmptyComponent={
            isLoading ? (
              <SkeletonList
                count={8}
                RowComponent={() => <SkeletonListRow hasAvatar lines={3} />}
              />
            ) : (
              <EmptyState
                illustration={LovingIllustration}
                title="No customers found"
                description={
                  search
                    ? "Try a different search"
                    : "Customers will appear here"
                }
                primaryAction={
                  !search && canUpdate
                    ? {
                        label: "Add Customer",
                        onPress: () => setCreateOpen(true),
                      }
                    : undefined
                }
              />
            )
          }
        />

        <CreateCustomerSheet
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
  tabsWrapper: { paddingTop: 10, paddingBottom: 10, paddingHorizontal: 16 },
  washAddBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    paddingTop: 4,
    paddingBottom: 40,
  },
  emptyContainer: {
    flex: 1,
  },
});
