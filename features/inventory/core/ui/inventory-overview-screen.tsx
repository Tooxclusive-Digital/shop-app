import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  SectionList,
  Pressable,
  Alert,
} from "react-native";
import { useState, useMemo, useCallback } from "react";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  useGetInventoryOverview,
  useGetStoreLocations,
} from "../hooks/use-inventory";
import { AdjustInventorySheet } from "./adjust-inventory-sheet";
import { usePersonLocations } from "@/shared/hooks/use-person-locations";
import { useOneLocation } from "@/shared/hooks/use-one-location";
import { shownSku } from "@/features/products/lib/generated-sku";
import { BarcodeScannerSheet } from "@/features/products/ui/barcode-scanner-sheet";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useInventoryPermissions } from "@/features/inventory/hooks/use-inventory-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { Colors } from "@/shared/constants/colors";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { SkeletonInventoryRow, SkeletonList } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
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
      notStocked: true,
      children: [],
    };
    g.inStock += Number(r.inStock ?? 0);
    g.committed += Number(r.committed ?? 0);
    g.onHand += Number(r.onHand ?? 0);
    g.lowStock = g.lowStock || Boolean(r.lowStock);
    g.notStocked = g.notStocked && Boolean(r.notStocked);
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
  // One location in the business: "Not stocked" only means something
  // beside other locations, so stock never held reads "No stock yet"
  // (docs/simple-by-default).
  const oneLocation = useOneLocation();
  const notStockedLabel = oneLocation ? "No stock yet" : "Not stocked";
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const [locationId, setLocationId] = useState<string | null>(null);
  // Only what's low, from Home's "Low on stock" row (?low=1) or the
  // summary's "N low stock".
  const { low } = useLocalSearchParams<{ low?: string }>();
  const [lowOnly, setLowOnly] = useState(low === "1");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [adjustRow, setAdjustRow] = useState<InventoryOverviewRow | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [pendingScan, setPendingScan] = useState<string | null>(null);
  const { permissions } = useAuthPermissions();
  const { canAdjust } = useInventoryPermissions(permissions);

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

  // Every location's stock stays visible; adjusting is only where the
  // person works, and the screen opens there (docs/location-access).
  const { mine, preferredId } = usePersonLocations(
    activeLocations,
    (l) => l.locationId,
  );
  const effectiveLocationId = useMemo(
    () =>
      locationId ??
      (activeLocations.some((l) => l.locationId === preferredId)
        ? preferredId
        : null) ??
      activeLocations[0]?.locationId ??
      null,
    [locationId, activeLocations, preferredId],
  );
  const canAdjustHere =
    canAdjust && mine.some((l) => l.locationId === effectiveLocationId);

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

  const allGroupedRows = useMemo(() => groupRows(rows), [rows]);
  const lowStockCount = allGroupedRows.filter((g) => g.lowStock).length;
  // Low only: the products with a low variant, showing just those variants.
  const groupedRows = useMemo(
    () =>
      lowOnly
        ? allGroupedRows
            .filter((g) => g.lowStock)
            .map((g) => ({ ...g, children: g.children.filter((c) => c.lowStock) }))
        : allGroupedRows,
    [allGroupedRows, lowOnly],
  );

  const locationChips = activeLocations.map((l) => ({
    value: l.locationId,
    label: l.name,
  }));

  /**
   * Resolves a scan against this location's stock.
   *
   * Matched against loaded rows rather than the barcode lookup endpoint,
   * which returns store-wide `available` instead of the per-location
   * on-hand/committed breakdown AdjustInventorySheet needs.
   *
   * The search box is cleared first: rows only ever holds what the
   * current search returned, so scanning while a search was active
   * looked up the code among a filtered subset and reported "not found"
   * for stock that was plainly there. Clearing refetches the location in
   * full, and the pending scan is resolved once those rows arrive.
   */
  const handleScanned = useCallback(
    (value: string) => {
      setScannerOpen(false);
      const trimmed = value.trim();
      if (!trimmed) return;

      const match = rows.find(
        (r) => r.sku === trimmed || r.barcode === trimmed,
      );
      if (match) {
        setExpandedIds((prev) => new Set(prev).add(match.productId));
        setAdjustRow(match);
        return;
      }

      if (search.trim()) {
        // Not in the filtered set — clear and let the effect below
        // resolve it against the whole location.
        setPendingScan(trimmed);
        setSearch("");
        return;
      }

      Alert.alert(
        "Not found",
        "No variant with that barcode or SKU in this location.",
      );
    },
    [rows, search],
  );

  // Resolves a scan that arrived while a search was narrowing the list,
  // once the unfiltered rows have loaded. A render-time check rather than
  // an effect: it reacts to data arriving, and the pendingScan guard
  // means it runs exactly once per scan.
  if (pendingScan && !isLoading) {
    const match = rows.find(
      (r) => r.sku === pendingScan || r.barcode === pendingScan,
    );
    setPendingScan(null);
    if (match) {
      setExpandedIds((prev) => new Set(prev).add(match.productId));
      setAdjustRow(match);
    } else {
      Alert.alert(
        "Not found",
        "No variant with that barcode or SKU in this location.",
      );
    }
  }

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
      // Low only lists just the low variants, so they show open.
      const expanded = lowOnly || expandedIds.has(item.productId);
      return (
        <RowCard>
          <Pressable
            style={({ pressed }) => [
              styles.groupRow,
              pressed && styles.groupRowPressed,
            ]}
            onPress={() => toggleExpand(item.productId)}
          >
            <View style={styles.groupLeft}>
              <Feather
                name={expanded ? "chevron-down" : "chevron-right"}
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
                  {item.notStocked ? ` · ${notStockedLabel}` : ""}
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
                <View style={styles.variantSeparator} />
                <View style={styles.variantRow}>
                  <View style={styles.variantLeft}>
                    <View style={styles.variantIndent} />
                    <View style={styles.variantInfo}>
                      <Text style={styles.variantTitle}>
                        {v.variantTitle ?? "Default"}
                      </Text>
                      {!!shownSku(v.sku, v.productId, v.variantId) && (
                        <Text style={styles.variantSku}>SKU: {v.sku}</Text>
                      )}
                      {v.lowStock ? (
                        <Text style={styles.variantLowStock}>Low stock</Text>
                      ) : v.notStocked ? (
                        <Text style={styles.variantNotStocked}>
                          {notStockedLabel}
                        </Text>
                      ) : null}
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
                    {canAdjustHere && (
                      <Pressable
                        style={styles.adjustBtn}
                        onPress={() => setAdjustRow(v)}
                      >
                        <Text style={styles.adjustBtnText}>Adjust</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              </View>
            ))}
        </RowCard>
      );
    },
    [expandedIds, toggleExpand, canAdjustHere, notStockedLabel, lowOnly],
  );

  if (locationsLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
          <WashHeader
            title="Stock overview"
            search={{
              value: search,
              onChange: setSearch,
              placeholder: "Search products or SKU...",
            }}
          />

          <SkeletonList count={8} RowComponent={SkeletonInventoryRow} />
        </View>
      </SafeAreaView>
    );
  }

  if (activeLocations.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        <View style={[styles.contentColumn, contentWidth]}>
          <WashHeader title="Stock overview" />
          <EmptyState
            icon="archive"
            title="No active locations"
            description="Create a warehouse or store location to track inventory"
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="Stock overview"
          right={
            canAdjust && mine.length > 0 ? (
              <>
                {/* Counting a delivery or a shelf, as opposed to the
                    camera beside it, which scans one item to adjust. */}
                <Pressable
                  style={styles.scanBtn}
                  onPress={() =>
                    router.push("/(screens)/inventory/count" as never)
                  }
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Count stock"
                >
                  <Feather
                    name="check-square"
                    size={18}
                    color={Colors.foreground}
                  />
                </Pressable>
                {canAdjustHere && (
                  <Pressable
                    style={styles.scanBtn}
                    onPress={() => setScannerOpen(true)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Scan to adjust one item"
                  >
                    <Feather name="camera" size={18} color={Colors.foreground} />
                  </Pressable>
                )}
              </>
            ) : undefined
          }
        />

        {locationChips.length > 1 && (
          <View style={styles.locationChips}>
            <SegmentedTabs
              tabs={locationChips}
              value={effectiveLocationId ?? ""}
              onChange={(v) => setLocationId(v)}
              scrollable
            />
          </View>
        )}

        {!isLoading && allGroupedRows.length > 0 && (
          <View style={styles.summaryBar}>
            <Text style={styles.summaryText}>
              {groupedRows.length} product{groupedRows.length !== 1 ? "s" : ""}
            </Text>
            {(lowStockCount > 0 || lowOnly) && (
              <Pressable
                onPress={() => setLowOnly((v) => !v)}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityState={{ selected: lowOnly }}
                accessibilityLabel={
                  lowOnly ? "Show all stock" : "Show only low stock"
                }
                style={[
                  styles.lowStockSummary,
                  lowOnly && styles.lowStockSummaryOn,
                ]}
              >
                <Feather
                  name="alert-triangle"
                  size={12}
                  color={Colors.warning}
                />
                <Text style={styles.lowStockSummaryText}>
                  {lowOnly ? "Low stock only · Show all" : `${lowStockCount} low stock`}
                </Text>
              </Pressable>
            )}
          </View>
        )}

        {isLoading ? (
          <SkeletonList count={8} RowComponent={SkeletonInventoryRow} />
        ) : groupedRows.length === 0 ? (
          <EmptyState
            icon="archive"
            title={lowOnly ? "Nothing is low here" : "No inventory found"}
            description={
              lowOnly
                ? "Every variant at this location is above its safety stock."
                : search
                  ? "Try a different search"
                  : "Products will appear here once stocked"
            }
          />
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

        <BarcodeScannerSheet
          open={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onScanned={handleScanned}
          title="Scan to Adjust Stock"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  locationChips: { paddingTop: 10, paddingBottom: 10, paddingHorizontal: 16 },
  scanBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.9)",
  },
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
  lowStockSummaryOn: { borderWidth: 1, borderColor: Colors.warning },
  lowStockSummaryText: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.warning,
  },
  listContent: { paddingTop: 4, paddingBottom: 40 },
  groupRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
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
  lowStockBadgeText: { fontSize: 9, fontWeight: "600", color: Colors.warning },
  stockCols: { flexDirection: "row", gap: 12 },
  stockCol: { alignItems: "center", minWidth: 44 },
  stockColLabel: { fontSize: 9, color: Colors.placeholder, fontWeight: "600" },
  stockColValue: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.foreground,
    marginTop: 2,
  },
  variantRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: Colors.muted,
  },
  variantLeft: { flex: 1, flexDirection: "row", alignItems: "center" },
  variantIndent: { width: 24 },
  variantInfo: { flex: 1 },
  variantTitle: { fontSize: 14, fontWeight: "500", color: Colors.foreground },
  variantSku: { fontSize: 11, color: Colors.placeholder, marginTop: 1 },
  variantLowStock: { fontSize: 11, color: Colors.warning, marginTop: 1 },
  variantNotStocked: { fontSize: 11, color: Colors.placeholder, marginTop: 1 },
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
});
