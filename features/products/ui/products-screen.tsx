import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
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
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useProductPermissions } from "../hooks/use-product-permissions";
import { useCollectionPermissions } from "@/features/collections/hooks/use-collection-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { FilterSheet, type FilterGroup } from "@/shared/ui/filter-sheet";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { RowCard } from "@/shared/ui/row-card";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  useInfiniteProducts,
  useDeleteProduct,
  type ProductSortParam,
} from "../hooks/use-products";
import { ProductRow } from "./product-row";
import { BarcodeScannerSheet } from "./barcode-scanner-sheet";
import { useBarcodeLookup } from "../hooks/use-barcode-lookup";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
import { useGetCollections } from "@/features/collections/hooks/use-collections";
import { CollectionRow } from "@/features/collections/ui/collection-row";
import { CreateCollectionSheet } from "@/features/collections/ui/create-collection-sheet";
import {
  SkeletonList,
  SkeletonOrderRow,
  SkeletonCollectionRow,
} from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import type { ProductListRow } from "../types/product.type";
import type { Collection } from "@/features/collections/types/collection.type";
import UnboxingIllustration from "@/assets/illustrations/unboxing.svg";
import PlantIllustration from "@/assets/illustrations/plant.svg";

type CatalogTab = "products" | "collections";
type StatusFilter = "active" | "draft" | "archived";
type ProductSort =
  "newest" | "oldest" | "name_asc" | "name_desc" | "stock_desc" | "stock_asc";
type CollectionSort = "newest" | "oldest" | "name_asc" | "name_desc";

const STATUS_OPTIONS: { label: string; value: StatusFilter }[] = [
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

const COLLECTION_SORT_OPTIONS: { label: string; value: CollectionSort }[] = [
  { label: "Newest first", value: "newest" },
  { label: "Oldest first", value: "oldest" },
  { label: "Name (A–Z)", value: "name_asc" },
  { label: "Name (Z–A)", value: "name_desc" },
];

function sortCollections(
  rows: Collection[],
  sort: CollectionSort,
): Collection[] {
  const copy = [...rows];
  switch (sort) {
    case "newest":
      return copy.sort(
        (a, b) =>
          new Date(b.createdAt ?? 0).getTime() -
          new Date(a.createdAt ?? 0).getTime(),
      );
    case "oldest":
      return copy.sort(
        (a, b) =>
          new Date(a.createdAt ?? 0).getTime() -
          new Date(b.createdAt ?? 0).getTime(),
      );
    case "name_asc":
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    case "name_desc":
      return copy.sort((a, b) => b.name.localeCompare(a.name));
  }
}

export function ProductsScreen() {
  const { activeStoreId } = useStoreScope();
  const tabBarHeight = useTabBarHeight();
  const [tab, setTab] = useState<CatalogTab>("products");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("active");
  const [productSort, setProductSort] = useState<ProductSort>("newest");
  const [collectionSort, setCollectionSort] =
    useState<CollectionSort>("newest");
  const [refreshing, setRefreshing] = useState(false);
  const [createCollectionOpen, setCreateCollectionOpen] = useState(false);
  const { permissions } = useAuthPermissions();
  const { canCreate: canCreateProduct } = useProductPermissions(permissions);
  const { canCreate: canCreateCollection } =
    useCollectionPermissions(permissions);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const debouncedSearch = useDebounceValue(search, 400);
  const deleteMutation = useDeleteProduct();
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

  const productParams = useMemo(
    () => ({
      storeId: activeStoreId ?? undefined,
      search: debouncedSearch.trim() || undefined,
      status: statusFilter,
      sort: productSort as ProductSortParam,
    }),
    [activeStoreId, debouncedSearch, statusFilter, productSort],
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
  const productsTotal = productsData?.pages[0]?.total ?? 0;
  // Only count deviations from the defaults, so an untouched screen doesn't
  // show a badge implying filters are applied.
  const activeFilterCount =
    tab === "products"
      ? (statusFilter !== "active" ? 1 : 0) + (productSort !== "newest" ? 1 : 0)
      : collectionSort !== COLLECTION_SORT_OPTIONS[0].value
        ? 1
        : 0;

  const filterGroups: FilterGroup<any>[] =
    tab === "products"
      ? [
          {
            label: "Status",
            value: statusFilter,
            options: STATUS_OPTIONS,
            onChange: setStatusFilter,
          },
          {
            label: "Sort by",
            value: productSort,
            options: PRODUCT_SORT_OPTIONS,
            onChange: setProductSort,
          },
        ]
      : [
          {
            label: "Sort by",
            value: collectionSort,
            options: COLLECTION_SORT_OPTIONS,
            onChange: setCollectionSort,
          },
        ];

  const sortedProducts = products;

  const {
    data: collectionsRaw = [],
    isLoading: collectionsLoading,
    refetch: refetchCollections,
  } = useGetCollections();

  const catalogTabs = useMemo(
    () => [
      {
        label: "Products",
        value: "products" as CatalogTab,
        count: productsTotal,
      },
      {
        label: "Collections",
        value: "collections" as CatalogTab,
        count: collectionsRaw.length,
      },
    ],
    [productsTotal, collectionsRaw.length],
  );
  const filteredCollections = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return q
      ? collectionsRaw.filter((c) => c.name.toLowerCase().includes(q))
      : collectionsRaw;
  }, [collectionsRaw, debouncedSearch]);
  const sortedCollections = useMemo(
    () => sortCollections(filteredCollections, collectionSort),
    [filteredCollections, collectionSort],
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchProducts(), refetchCollections()]);
    setRefreshing(false);
  }, [refetchProducts, refetchCollections]);

  const handleDelete = (product: ProductListRow) => {
    Alert.alert(
      "Delete product",
      `Delete "${product.name}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteMutation.mutate(product.id),
        },
      ],
    );
  };

  const contentWidth = useContentWidth();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash height={420} />
      <View style={[styles.container, contentWidth]}>
        {/* Header — search takes over the title row when open, so the
            screen never carries a title band and a search band at once. */}
        <View style={styles.header}>
          {searchOpen ? (
            <View style={styles.searchBox}>
              <Feather name="search" size={16} color={Colors.placeholder} />
              <TextInput
                style={styles.searchInput}
                placeholder={
                  tab === "products"
                    ? "Search products…"
                    : "Search collections…"
                }
                placeholderTextColor={Colors.placeholder}
                value={search}
                onChangeText={setSearch}
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus
              />
              <Pressable
                onPress={() => {
                  setSearch("");
                  setSearchOpen(false);
                }}
                hitSlop={8}
              >
                <Feather name="x" size={18} color={Colors.placeholder} />
              </Pressable>
            </View>
          ) : (
            <>
              <Text style={styles.headerTitle}>Product</Text>
              <View style={styles.headerActions}>
                <Pressable
                  style={styles.headerIconBtn}
                  onPress={() => setSearchOpen(true)}
                  hitSlop={8}
                >
                  <Feather name="search" size={20} color={Colors.foreground} />
                </Pressable>
                {(tab === "products"
                  ? canCreateProduct
                  : canCreateCollection) && (
                  <Pressable
                    style={styles.headerAddBtn}
                    onPress={() =>
                      tab === "products"
                        ? router.push("/(screens)/products/create" as any)
                        : setCreateCollectionOpen(true)
                    }
                  >
                    <Feather name="plus" size={20} color="#fff" />
                  </Pressable>
                )}
              </View>
            </>
          )}
        </View>

        {/* Tabs and the filter/scan actions share one row — a whole band for
            a single button wasn't paying for itself. */}
        <View style={styles.tabsRow}>
          <View style={styles.tabsFlex}>
            <SegmentedTabs tabs={catalogTabs} value={tab} onChange={setTab} />
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.iconAction,
              activeFilterCount > 0 && styles.iconActionActive,
              pressed && styles.filterBtnPressed,
            ]}
            onPress={() => setFiltersOpen(true)}
          >
            <Feather
              name="sliders"
              size={17}
              color={activeFilterCount > 0 ? Colors.primary : Colors.foreground}
            />
            {activeFilterCount > 0 && (
              <View style={styles.filterCount}>
                <Text style={styles.filterCountText}>{activeFilterCount}</Text>
              </View>
            )}
          </Pressable>

          {tab === "products" && (
            <Pressable
              style={({ pressed }) => [
                styles.iconAction,
                pressed && styles.filterBtnPressed,
              ]}
              onPress={() => setScannerOpen(true)}
            >
              <Ionicons name="scan" size={17} color={Colors.foreground} />
            </Pressable>
          )}
        </View>

        {/* Content */}
        {tab === "products" ? (
          productsLoading ? (
            <SkeletonList count={6} RowComponent={SkeletonOrderRow} />
          ) : products.length === 0 ? (
            <EmptyState
              illustration={UnboxingIllustration}
              title="No products found"
              description={
                search ? "Try a different search" : "Add your first product"
              }
              primaryAction={
                !search
                  ? {
                      label: "Add Product",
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
              renderItem={({ item }) => (
                <RowCard>
                  <ProductRow
                    product={item}
                    onPress={() =>
                      router.push(`/(screens)/products/${item.id}` as any)
                    }
                  />
                </RowCard>
              )}
            />
          )
        ) : collectionsLoading ? (
          <SkeletonList count={6} RowComponent={SkeletonCollectionRow} />
        ) : sortedCollections.length === 0 ? (
          <EmptyState
            illustration={PlantIllustration}
            title="No collections yet"
            description="Create collections to organize your products"
            primaryAction={{
              label: "Create Collection",
              onPress: () => setCreateCollectionOpen(true),
            }}
          />
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Colors.primary}
              />
            }
          >
            {sortedCollections.map((item) => (
              <RowCard key={item.id}>
                <CollectionRow
                  collection={item}
                  onPress={() =>
                    router.push(`/(screens)/collections/${item.id}` as any)
                  }
                />
              </RowCard>
            ))}
            <View style={{ height: tabBarHeight + 40 }} />
          </ScrollView>
        )}

        <FilterSheet
          visible={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          groups={filterGroups}
        />

        <CreateCollectionSheet
          open={createCollectionOpen}
          onClose={() => setCreateCollectionOpen(false)}
        />

        <BarcodeScannerSheet
          open={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onScanned={handleScanned}
          title="Scan Product"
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
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: Colors.foreground,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBtnPressed: { opacity: 0.6 },
  // Corner badge on the icon button rather than inline — the button is a
  // 38px square now, not a wide labelled control.
  filterCount: {
    position: "absolute",
    top: -5,
    right: -5,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: Colors.background,
  },
  filterCountText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#fff",
  },
  headerAddBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  tabsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 10,
    paddingHorizontal: 16,
  },
  tabsFlex: { flex: 1 },
  iconAction: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  iconActionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  searchBox: {
    // Fills the header row it now lives in, where it used to be the sole
    // child of its own full-width band.
    flex: 1,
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
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.foreground,
  },
  listContent: { paddingTop: 10 },
});
