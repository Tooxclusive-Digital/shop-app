import {
  View,
  Text,
  SectionList,
  StyleSheet,
  Pressable,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useMemo, useCallback } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { FilterChips } from "@/shared/ui/filter-chips";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useGetProducts, useDeleteProduct } from "../hooks/use-products";
import { ProductRow } from "./product-row";
import { SkeletonList, SkeletonOrderRow } from "@/shared/ui/skeleton";
import type { ProductListRow, ProductStatus } from "../types/product.type";

type StatusFilter = "active" | "draft" | "archived";

type Section = { title: string; data: ProductListRow[] };

const TABS: { label: string; value: StatusFilter }[] = [
  { label: "Published", value: "active" },
  { label: "Draft", value: "draft" },
  { label: "Archived", value: "archived" },
];

function getSectionTitle(dateStr: string | Date): string {
  const date = new Date(dateStr);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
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
  return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

function groupIntoSections(products: ProductListRow[]): Section[] {
  const map = new Map<string, ProductListRow[]>();
  for (const p of products) {
    if (!p.createdAt) continue;
    const title = getSectionTitle(p.createdAt);
    if (!map.has(title)) map.set(title, []);
    map.get(title)!.push(p);
  }
  const sections: Section[] = [];
  map.forEach((data, title) => sections.push({ title, data }));
  return sections;
}

export function ProductsScreen() {
  const { activeStoreId } = useStoreScope();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("active");
  const [refreshing, setRefreshing] = useState(false);

  const debouncedSearch = useDebounceValue(search, 400);
  const deleteMutation = useDeleteProduct();

  const params = useMemo(
    () => ({
      storeId: activeStoreId ?? undefined,
      search: debouncedSearch.trim() || undefined,
      status: statusFilter,
      limit: 50,
      offset: 0,
    }),
    [activeStoreId, debouncedSearch, statusFilter],
  );

  const { data, isLoading, refetch } = useGetProducts(params);
  const products = data?.rows ?? [];
  const sections = useMemo(() => groupIntoSections(products), [products]);

  const chips = TABS.map((t) => ({ ...t, count: undefined }));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleDelete = (product: ProductListRow) => {
    Alert.alert("Delete product", `Delete "${product.name}"? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteMutation.mutate(product.id),
      },
    ]);
  };

  const renderItem = useCallback(
    ({ item }: { item: ProductListRow }) => (
      <ProductRow
        product={item}
        onPress={() => router.push(`/(screens)/products/${item.id}` as any)}
      />
    ),
    [],
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: Section }) => (
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{section.title}</Text>
        <Text style={styles.sectionCount}>
          {section.data.length} product{section.data.length !== 1 ? "s" : ""}
        </Text>
      </View>
    ),
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <ScreenHeader
          title="Products"
          actionIcon="add-circle-outline"
          onAction={() => router.push("/(screens)/products/create" as any)}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search products…"
        />

        <View style={styles.tabsWrapper}>
          <FilterChips chips={chips} value={statusFilter} onChange={setStatusFilter} />
        </View>

        {isLoading ? (
          <SkeletonList count={6} RowComponent={SkeletonOrderRow} />
        ) : products.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="cube-outline" size={48} color={Colors.border} />
            <Text style={styles.emptyTitle}>No products found</Text>
            <Text style={styles.emptySubtitle}>
              {search ? "Try a different search" : "Add your first product"}
            </Text>
            {!search && (
              <Pressable
                style={styles.createBtn}
                onPress={() => router.push("/(screens)/products/create" as any)}
              >
                <Text style={styles.createBtnText}>Add Product</Text>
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
            contentContainerStyle={styles.listContent}
            stickySectionHeadersEnabled
          />
        )}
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
  sectionCount: { fontSize: 11, color: Colors.subtle },
  separator: { height: 1, backgroundColor: Colors.borderFaint },
  emptyBox: {
    flex: 1,
    paddingTop: 80,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 32,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: Colors.foreground },
  emptySubtitle: { fontSize: 13, color: Colors.placeholder, textAlign: "center" },
  createBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  createBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
});
