import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  SectionList,
  Pressable,
  TextInput,
} from "react-native";
import { useState, useMemo, useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  useGetInventoryOverview,
  useGetStoreLocations,
} from "../hooks/use-inventory";
import { AdjustInventorySheet } from "./adjust-inventory-sheet";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { FilterChips } from "@/shared/ui/filter-chips";
import { Colors } from "@/shared/constants/colors";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { SkeletonInventoryRow, SkeletonList } from "@/shared/ui/skeleton";
import type {
  InventoryGroupRow,
  InventoryOverviewRow,
} from "../types/inventory.type";

function groupRows(rows: InventoryOverviewRow[]): InventoryGroupRow[] {
  const map = new Map<string, InventoryGroupRow>();
  for (const r of rows) {
    const key = r.productId;
    const g: InventoryGroupRow = map.get(key) ?? {
      productId: r.productId,
      productName: r.productName ?? "Unknown product",
      inStock: 0,
      committed: 0,
      onHand: 0,
      lowStock: false,
      children: [],
    };
    g.inStock += Number(r.inStock ?? 0);
    g.committed += Number(r.committed ?? 0);
    g.onHand += Number(r.onHand ?? 0);
    g.lowStock = g.lowStock || Boolean(r.lowStock);
    g.children.push(r);
    map.set(key, g);
  }
  for (const g of map.values()) {
    g.children.sort((a, b) =>
      (a.variantTitle ?? "").localeCompare(b.variantTitle ?? ""),
    );
  }
  return Array.from(map.values()).sort((a, b) =>
    a.productName.localeCompare(b.productName),
  );
}

export function InventoryOverviewScreen() {
  const { activeStoreId } = useStoreScope();
  const [locationId, setLocationId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [adjustRow, setAdjustRow] = useState<InventoryOverviewRow | null>(null);

  const debouncedSearch = useDebounceValue(search, 400);

  const { data: locations = [], isLoading: locationsLoading } =
    useGetStoreLocations(activeStoreId);

  const activeLocations = useMemo(() => {
    return [...locations]
      .filter((l) => l.isActive)
      .sort((a, b) => {
        if (a.type === "warehouse" && b.type !== "warehouse") return -1;
        if (b.type === "warehouse" && a.type !== "warehouse") return 1;
        if (a.isPrimary && !b.isPrimary) return -1;
        if (b.isPrimary && !a.isPrimary) return 1;
        return a.name.localeCompare(b.name);
      });
  }, [locations]);

  const effectiveLocationId = useMemo(
    () => locationId ?? activeLocations[0]?.locationId ?? null,
    [locationId, activeLocations],
  );

  const params = useMemo(() => {
    if (!activeStoreId || !effectiveLocationId) return null;
    return {
      storeId: activeStoreId,
      locationId: effectiveLocationId,
      search: debouncedSearch.trim() || undefined,
      limit: 1000,
      offset: 0,
    };
  }, [activeStoreId, effectiveLocationId, debouncedSearch]);

  const {
    data: rows = [],
    isLoading,
    refetch,
  } = useGetInventoryOverview(params);

  const groupedRows = useMemo(() => groupRows(rows), [rows]);
  const lowStockCount = groupedRows.filter((g) => g.lowStock).length;

  const locationChips = activeLocations.map((l) => ({
    value: l.locationId,
    label: l.name,
  }));

  const toggleExpand = useCallback((productId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderSectionHeader = useCallback(() => null, []);

  const renderItem = useCallback(
    ({ item }: { item: InventoryGroupRow }) => {
      const expanded = expandedIds.has(item.productId);
      return (
        <View>
          <Pressable
            style={({ pressed }) => [
              styles.groupRow,
              pressed && styles.groupRowPressed,
            ]}
            onPress={() => toggleExpand(item.productId)}
          >
            <View style={styles.groupLeft}>
              <Ionicons
                name={expanded ? "chevron-down" : "chevron-forward"}
                size={16}
                color={Colors.placeholder}
              />
              <View style={styles.groupInfo}>
                <View style={styles.groupNameRow}>
                  <Text style={styles.groupName} numberOfLines={1}>
                    {item.productName}
                  </Text>
                  {item.lowStock && (
                    <View style={styles.lowStockBadge}>
                      <Text style={styles.lowStockBadgeText}>Low</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.groupMeta}>
                  {item.children.length} variant
                  {item.children.length !== 1 ? "s" : ""}
                </Text>
              </View>
            </View>

            <View style={styles.stockCols}>
              <View style={styles.stockCol}>
                <Text style={styles.stockColLabel}>Stock</Text>
                <Text style={styles.stockColValue}>{item.inStock}</Text>
              </View>
              <View style={styles.stockCol}>
                <Text style={styles.stockColLabel}>On Hand</Text>
                <Text style={styles.stockColValue}>{item.onHand}</Text>
              </View>
            </View>
          </Pressable>

          {expanded &&
            item.children.map((v, i) => (
              <View key={v.variantId}>
                <View style={styles.variantRow}>
                  <View style={styles.variantLeft}>
                    <View style={styles.variantIndent} />
                    <View style={styles.variantInfo}>
                      <Text style={styles.variantTitle}>
                        {v.variantTitle ?? "Default"}
                      </Text>
                      {v.sku && (
                        <Text style={styles.variantSku}>SKU: {v.sku}</Text>
                      )}
                      {v.lowStock && (
                        <Text style={styles.variantLowStock}>Low stock</Text>
                      )}
                    </View>
                  </View>

                  <View style={styles.variantRight}>
                    <View style={styles.stockCols}>
                      <View style={styles.stockCol}>
                        <Text style={styles.stockColLabel}>Stock</Text>
                        <Text style={styles.stockColValue}>{v.inStock}</Text>
                      </View>
                      <View style={styles.stockCol}>
                        <Text style={styles.stockColLabel}>On Hand</Text>
                        <Text style={styles.stockColValue}>{v.onHand}</Text>
                      </View>
                    </View>
                    <Pressable
                      style={styles.adjustBtn}
                      onPress={() => setAdjustRow(v)}
                    >
                      <Text style={styles.adjustBtnText}>Adjust</Text>
                    </Pressable>
                  </View>
                </View>
                {i < item.children.length - 1 && (
                  <View style={styles.variantSeparator} />
                )}
              </View>
            ))}

          <View style={styles.separator} />
        </View>
      );
    },
    [expandedIds, toggleExpand],
  );

  if (locationsLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScreenHeader title="Stock Overview" />
        <SkeletonList count={8} RowComponent={SkeletonInventoryRow} />
      </SafeAreaView>
    );
  }

  if (activeLocations.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScreenHeader title="Stock Overview" />
        <View style={styles.emptyBox}>
          <Ionicons name="location-outline" size={48} color={Colors.border} />
          <Text style={styles.emptyTitle}>No active locations</Text>
          <Text style={styles.emptySubtitle}>
            Create a warehouse or store location to track inventory
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader title="Stock Overview" />

      {locationChips.length > 1 && (
        <View style={styles.locationChips}>
          <FilterChips
            chips={locationChips}
            value={effectiveLocationId ?? ""}
            onChange={(v) => setLocationId(v)}
          />
        </View>
      )}

      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons
            name="search-outline"
            size={16}
            color={Colors.placeholder}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products or SKU..."
            placeholderTextColor={Colors.placeholder}
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")} hitSlop={8}>
              <Ionicons
                name="close-circle"
                size={16}
                color={Colors.placeholder}
              />
            </Pressable>
          )}
        </View>
      </View>

      {!isLoading && groupedRows.length > 0 && (
        <View style={styles.summaryBar}>
          <Text style={styles.summaryText}>
            {groupedRows.length} product{groupedRows.length !== 1 ? "s" : ""}
          </Text>
          {lowStockCount > 0 && (
            <View style={styles.lowStockSummary}>
              <Ionicons
                name="warning-outline"
                size={12}
                color={Colors.warning}
              />
              <Text style={styles.lowStockSummaryText}>
                {lowStockCount} low stock
              </Text>
            </View>
          )}
        </View>
      )}

      {isLoading ? (
        <SkeletonList count={8} RowComponent={SkeletonInventoryRow} />
      ) : groupedRows.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="layers-outline" size={48} color={Colors.border} />
          <Text style={styles.emptyTitle}>No inventory found</Text>
          <Text style={styles.emptySubtitle}>
            {search
              ? "Try a different search"
              : "Products will appear here once stocked"}
          </Text>
        </View>
      ) : (
        <SectionList
          sections={[{ title: "", data: groupedRows }]}
          keyExtractor={(item) => item.productId}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          stickySectionHeadersEnabled={false}
        />
      )}

      {adjustRow && effectiveLocationId && (
        <AdjustInventorySheet
          open={!!adjustRow}
          onClose={() => setAdjustRow(null)}
          row={adjustRow}
          locationId={effectiveLocationId}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.card },
  locationChips: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    backgroundColor: Colors.card,
  },
  searchRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    backgroundColor: Colors.card,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.muted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  summaryBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  summaryText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  lowStockSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: Colors.warningLight,
    borderRadius: 6,
  },
  lowStockSummaryText: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.warning,
  },
  listContent: { paddingBottom: 40 },
  groupRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.card,
    gap: 10,
  },
  groupRowPressed: { backgroundColor: Colors.muted },
  groupLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  groupInfo: { flex: 1 },
  groupNameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  groupName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  groupMeta: { fontSize: 11, color: Colors.placeholder, marginTop: 2 },
  lowStockBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: Colors.warningLight,
    borderRadius: 4,
  },
  lowStockBadgeText: { fontSize: 9, fontWeight: "700", color: Colors.warning },
  stockCols: { flexDirection: "row", gap: 12 },
  stockCol: { alignItems: "center", minWidth: 44 },
  stockColLabel: {
    fontSize: 9,
    color: Colors.placeholder,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  stockColValue: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.foreground,
    marginTop: 2,
  },
  separator: { height: 1, backgroundColor: Colors.borderFaint },
  variantRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Colors.background,
  },
  variantLeft: { flex: 1, flexDirection: "row", alignItems: "center" },
  variantIndent: { width: 24 },
  variantInfo: { flex: 1 },
  variantTitle: { fontSize: 13, fontWeight: "500", color: Colors.foreground },
  variantSku: { fontSize: 11, color: Colors.placeholder, marginTop: 1 },
  variantLowStock: { fontSize: 11, color: Colors.warning, marginTop: 1 },
  variantRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  adjustBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Colors.primaryLight,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  adjustBtnText: { fontSize: 12, fontWeight: "600", color: Colors.primary },
  variantSeparator: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginLeft: 40,
  },
  emptyBox: {
    flex: 1,
    paddingTop: 80,
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 32,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: Colors.foreground },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.placeholder,
    textAlign: "center",
  },
});
