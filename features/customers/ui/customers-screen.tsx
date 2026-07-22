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
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
import LovingIllustration from "@/assets/illustrations/loving.svg";

type CustomerTab = "all" | "customer" | "subscriber";

export function CustomersScreen() {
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
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Customers</Text>
          {canUpdate && (
            <Pressable
              style={styles.headerAddBtn}
              onPress={() => setCreateOpen(true)}
            >
              <Feather name="plus" size={20} color="#fff" />
            </Pressable>
          )}
        </View>

        <View style={styles.tabsWrapper}>
          <SegmentedTabs tabs={chips} value={tab} onChange={setTab} />
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color={Colors.placeholder} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name, email, phone..."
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
  tabsWrapper: { paddingTop: 10, paddingBottom: 10, paddingHorizontal: 16 },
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
  listContent: {
    paddingTop: 4,
    paddingBottom: 40,
  },
  emptyContainer: {
    flex: 1,
  },
});
