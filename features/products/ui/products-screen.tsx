import {
  View,
  Text,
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
import { router, useNavigation } from "expo-router";
import { Feather, Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useProductPermissions } from "../hooks/use-product-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { FilterSheet, type FilterGroup } from "@/shared/ui/filter-sheet";
import { useGetCollections } from "@/features/collections/hooks/use-collections";
import type { Collection } from "@/features/collections/types/collection.type";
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
import { ManageProductsSheet } from "./manage-products-sheet";
import { useBarcodeLookup } from "../hooks/use-barcode-lookup";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
import { SkeletonList, SkeletonOrderRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import type { ProductListRow } from "../types/product.type";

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
  // This screen renders in two places: the Products tab, which sits
  // inside the drawer navigator, and /(screens)/products, which does not
  // — that is how a bookings merchant reaches it after Products gave up
  // its tab slot (see (tabs)/_layout.tsx). useNavigation("/(drawer)")
  // throws outside the drawer, so walk up from this screen's own
  // navigator instead: getParent() returns undefined rather than
  // throwing, and the menu button only renders when a drawer is there to
  // open. A pushed screen has the back arrow instead, so nothing is lost.
  const navigation = useNavigation();
  // The drawer sets no navigator id (see (drawer)/_layout.tsx), so it is
  // identified by the one method only a drawer has rather than by name.
  const openDrawer = (
    navigation.getParent() as unknown as { openDrawer?: () => void } | undefined
  )?.openDrawer;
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);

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
  const activeFilterCount =
    (statusFilter !== "active" ? 1 : 0) +
    (productSort !== "newest" ? 1 : 0) +
    (collectionId ? 1 : 0);

  const filterGroups: FilterGroup<any>[] = [
    {
      label: "Status",
      value: statusFilter,
      options: STATUS_OPTIONS,
      onChange: setStatusFilter,
    },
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
        {/* Header — title + settings + add only. Search/filter/scan live in
            the row below, left-aligned. */}
        <View style={styles.header}>
          <View style={styles.headerTitleGroup}>
            {/* The header is this screen's own, not a navigator's, so
                nothing else provides a way out: pushed from the drawer
                there is no tab bar to escape to, and no back arrow
                unless this draws one. Same slot either way — the drawer
                menu when there is a drawer, back when it was pushed. */}
            {/* A tab has no back and no menu (More replaced the drawer);
                pushed from More, it gets a back arrow. */}
            {!openDrawer && (
              <Pressable
                style={styles.headerMenuBtn}
                hitSlop={8}
                onPress={() => router.back()}
                accessibilityLabel="Back"
              >
                <Feather name="arrow-left" size={22} color={Colors.foreground} />
              </Pressable>
            )}
            <Text style={styles.headerTitle}>Products</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              style={styles.headerIconBtn}
              onPress={() => setManageOpen(true)}
              hitSlop={8}
            >
              <Feather name="settings" size={20} color={Colors.foreground} />
            </Pressable>
            {canCreateProduct && (
              <Pressable
                style={styles.headerAddBtn}
                onPress={() => router.push("/(screens)/products/create" as any)}
              >
                <Feather name="plus" size={20} color="#fff" />
              </Pressable>
            )}
          </View>
        </View>

        {/* Search / filter / scan — search takes over this whole row when
            open, so the row never carries a search box and the icon
            buttons at once. */}
        <View style={styles.tabsRow}>
          {searchOpen ? (
            <View style={styles.searchBox}>
              <Feather name="search" size={16} color={Colors.placeholder} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search products…"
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
              <Pressable
                style={({ pressed }) => [
                  styles.iconAction,
                  pressed && styles.filterBtnPressed,
                ]}
                onPress={() => setSearchOpen(true)}
              >
                <Feather name="search" size={17} color={Colors.foreground} />
              </Pressable>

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

              <Pressable
                style={({ pressed }) => [
                  styles.iconAction,
                  pressed && styles.filterBtnPressed,
                ]}
                onPress={() => setScannerOpen(true)}
              >
                <Ionicons name="scan" size={17} color={Colors.foreground} />
              </Pressable>
            </>
          )}
        </View>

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
          title="Scan Product"
        />

        <ManageProductsSheet
          open={manageOpen}
          onClose={() => setManageOpen(false)}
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
  headerTitleGroup: { flexDirection: "row", alignItems: "center", gap: 4 },
  headerMenuBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "600",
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
    fontWeight: "600",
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
    justifyContent: "flex-end",
    gap: 8,
    paddingTop: 10,
    paddingHorizontal: 16,
  },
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
