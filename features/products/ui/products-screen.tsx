import {
  View,
  Text,
  Pressable,
  StyleSheet,
  RefreshControl,
  FlatList,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useMemo, useCallback } from "react";
import { router } from "expo-router";
import { Feather, Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { ListScreenHeader } from "@/shared/ui/list-screen-header";
import { FilterTabs } from "@/shared/ui/filter-tabs";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useProductPermissions } from "../hooks/use-product-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { FilterSheet, type FilterGroup } from "@/shared/ui/filter-sheet";
import { useGetCollections } from "@/features/collections/hooks/use-collections";
import type { Collection } from "@/features/collections/types/collection.type";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  useInfiniteProducts,
  type ProductSortParam,
} from "../hooks/use-products";
import { ProductRow } from "./product-row";
import { BarcodeScannerSheet } from "./barcode-scanner-sheet";
import { useBarcodeLookup } from "../hooks/use-barcode-lookup";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
import { SkeletonList, SkeletonOrderRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";

type StatusFilter = "all" | "active" | "draft" | "archived";

/** Each collection followed by its sub-collections, alphabetical at each
 * level and with their depth, so the list reads like the tree. */
function collectionsInTreeOrder(all: Collection[]) {
  const byParent = new Map<string | null, Collection[]>();
  const ids = new Set(all.map((c) => c.id));
  for (const c of all) {
    // A parent that isn't in the list puts the child at the top level.
    const key = c.parentId && ids.has(c.parentId) ? c.parentId : null;
    byParent.set(key, [...(byParent.get(key) ?? []), c]);
  }
  const out: { collection: Collection; depth: number }[] = [];
  const seen = new Set<string>();
  const walk = (parentId: string | null, depth: number) => {
    const kids = [...(byParent.get(parentId) ?? [])].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    for (const c of kids) {
      if (seen.has(c.id)) continue;
      seen.add(c.id);
      out.push({ collection: c, depth });
      walk(c.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}
type ProductSort =
  | "newest"
  | "oldest"
  | "name_asc"
  | "name_desc"
  | "stock_desc"
  | "stock_asc";

const STATUS_OPTIONS: { label: string; value: StatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "Published", value: "active" },
  { label: "Draft", value: "draft" },
  { label: "Archived", value: "archived" },
];

const PRODUCT_SORT_OPTIONS: { label: string; value: ProductSort }[] = [
  { label: "Newest first", value: "newest" },
  { label: "Oldest first", value: "oldest" },
  { label: "Name (A–Z)", value: "name_asc" },
  { label: "Name (Z–A)", value: "name_desc" },
  { label: "Stock (high to low)", value: "stock_desc" },
  { label: "Stock (low to high)", value: "stock_asc" },
];

export function ProductsScreen() {
  const { activeStoreId } = useStoreScope();
  const tabBarHeight = useTabBarHeight();
  const [search, setSearch] = useState("");
  // Defaults to "active"/Published — the list a merchant checks day to
  // day is what's live on the storefront, not drafts/archived clutter.
  // A newly-created draft is still reachable via the status filter.
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("active");
  const [productSort, setProductSort] = useState<ProductSort>("newest");
  const [refreshing, setRefreshing] = useState(false);
  const { permissions } = useAuthPermissions();
  const { canCreate: canCreateProduct } = useProductPermissions(permissions);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const debouncedSearch = useDebounceValue(search, 400);
  const barcodeLookup = useBarcodeLookup();

  const handleScanned = async (value: string) => {
    setScannerOpen(false);
    try {
      const result = await barcodeLookup.mutateAsync(value);
      router.push(`/(screens)/products/${result.productId}` as any);
    } catch {
      Alert.alert("Not found", "No product matches that barcode.");
    }
  };

  // A collection narrows the list, its sub-collections included, as
  // admin's category filter (#130).
  const [collectionFilter, setCollectionFilter] = useState("all");
  const { data: collections = [] } = useGetCollections();
  const collectionOptions = useMemo(
    () => [
      { label: "All", value: "all" },
      // Em spaces indent a sub-collection under its parent.
      ...collectionsInTreeOrder(collections).map(({ collection, depth }) => ({
        label: "\u2003".repeat(depth) + collection.name,
        value: collection.id,
      })),
    ],
    [collections],
  );
  // A collection from another store, or since deleted, filters nothing.
  const collectionId = collections.some((c) => c.id === collectionFilter)
    ? collectionFilter
    : undefined;

  const productParams = useMemo(
    () => ({
      storeId: activeStoreId ?? undefined,
      search: debouncedSearch.trim() || undefined,
      status: statusFilter,
      sort: productSort as ProductSortParam,
      categoryId: collectionId,
    }),
    [activeStoreId, debouncedSearch, statusFilter, productSort, collectionId],
  );

  const {
    data: productsData,
    isLoading: productsLoading,
    refetch: refetchProducts,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteProducts(productParams);
  // De-dupe across pages — offset paging can hand back a row twice when
  // new rows shift the pages between fetches.
  const products = useMemo(() => {
    const rows = productsData?.pages.flatMap((p) => p.rows) ?? [];
    const seen = new Set<string>();
    return rows.filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    });
  }, [productsData]);
  // Only count deviations from the defaults, so an untouched screen doesn't
  // show a badge implying filters are applied.
  // Status is the tabs; the sheet keeps collection and sort.
  const activeFilterCount =
    (productSort !== "newest" ? 1 : 0) + (collectionId ? 1 : 0);

  const filterGroups: FilterGroup<any>[] = [
    // No group at all when there's nothing to filter by.
    ...(collections.length > 0
      ? [
          {
            label: "Collection",
            value: collectionId ?? "all",
            options: collectionOptions,
            onChange: setCollectionFilter,
          },
        ]
      : []),
    {
      label: "Sort by",
      value: productSort,
      options: PRODUCT_SORT_OPTIONS,
      onChange: setProductSort,
    },
  ];

  const sortedProducts = products;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetchProducts();
    setRefreshing(false);
  }, [refetchProducts]);


  const contentWidth = useContentWidth();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.container, contentWidth]}>
        <ListScreenHeader
          title="Products"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search products"
          onAdd={
            canCreateProduct
              ? () => router.push("/(screens)/products/create" as any)
              : undefined
          }
          addLabel="New product"
          actions={
            <>
              <Pressable
                style={({ pressed }) => [
                  styles.iconBtn,
                  pressed && styles.pressed,
                ]}
                onPress={() => setScannerOpen(true)}
                hitSlop={6}
                accessibilityLabel="Scan a barcode"
              >
                <Ionicons name="scan" size={20} color={Colors.foreground} />
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.iconBtn,
                  pressed && styles.pressed,
                ]}
                onPress={() => setFiltersOpen(true)}
                hitSlop={6}
                accessibilityLabel={
                  activeFilterCount > 0
                    ? `Filter and sort, ${activeFilterCount} on`
                    : "Filter and sort"
                }
              >
                <Feather
                  name="sliders"
                  size={20}
                  color={
                    activeFilterCount > 0 ? Colors.primary : Colors.foreground
                  }
                />
                {activeFilterCount > 0 && (
                  <View style={styles.filterCount}>
                    <Text style={styles.filterCountText}>
                      {activeFilterCount}
                    </Text>
                  </View>
                )}
              </Pressable>
            </>
          }
        />

        <FilterTabs
          tabs={STATUS_OPTIONS}
          value={statusFilter}
          onChange={setStatusFilter}
        />

        {/* Content */}
        {productsLoading ? (
          <SkeletonList count={6} RowComponent={SkeletonOrderRow} />
        ) : products.length === 0 ? (
          <EmptyState
            icon="box"
            title="No products found"
            description={
              search ? "Try a different search" : "Add your first product"
            }
            primaryAction={
              !search
                ? {
                    label: "New product",
                    onPress: () =>
                      router.push("/(screens)/products/create" as any),
                  }
                : undefined
            }
          />
        ) : (
          <FlatList
            data={sortedProducts}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: tabBarHeight + 20 },
            ]}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Colors.primary}
              />
            }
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
            renderItem={({ item, index }) => (
              <ProductRow
                product={item}
                showStatus={statusFilter === "all"}
                last={index === sortedProducts.length - 1}
                onPress={() =>
                  router.push(`/(screens)/products/${item.id}` as any)
                }
              />
            )}
          />
        )}

        <FilterSheet
          visible={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          groups={filterGroups}
        />

        <BarcodeScannerSheet
          open={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onScanned={handleScanned}
          title="Scan a product"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.6 },
  filterCount: {
    position: "absolute",
    top: 4,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  filterCountText: { fontSize: 10, fontWeight: "600", color: "#fff" },
  listContent: { paddingHorizontal: 16, paddingTop: 4 },
});
