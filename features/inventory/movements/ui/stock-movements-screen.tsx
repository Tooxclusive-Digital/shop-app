import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  FlatList,
  TextInput,
  Pressable,
} from "react-native";
import { useState, useMemo, useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetLedger } from "../hooks/use-ledger";
import { FilterChips } from "@/shared/ui/filter-chips";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { Colors } from "@/shared/constants/colors";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import type { InventoryLedgerRow, LedgerTab } from "../types/ledger.type";
import { FormattedDateTime } from "@/shared/utils/format-date";
import { SkeletonLedgerRow, SkeletonList } from "@/shared/ui/skeleton";

const TABS: { label: string; value: LedgerTab }[] = [
  { label: "All", value: "all" },
  { label: "Deductions", value: "deductions" },
  { label: "Reservations", value: "reservations" },
  { label: "Releases", value: "releases" },
  { label: "Transfers", value: "transfers" },
  { label: "Adjustments", value: "adjustments" },
];

const TYPE_CONFIG: Record<
  string,
  { label: string; bg: string; color: string }
> = {
  fulfill: { label: "Deducted", bg: Colors.errorLight, color: Colors.error },
  pos_deduct: { label: "Deducted", bg: Colors.errorLight, color: Colors.error },
  reserve: {
    label: "Reserved",
    bg: Colors.warningLight,
    color: Colors.warning,
  },
  release: { label: "Released", bg: Colors.muted, color: Colors.placeholder },
  transfer_in: {
    label: "Transfer In",
    bg: Colors.infoLight,
    color: Colors.info,
  },
  transfer_out: {
    label: "Transfer Out",
    bg: Colors.muted,
    color: Colors.placeholder,
  },
  adjustment: {
    label: "Adjustment",
    bg: Colors.primaryLight,
    color: Colors.primary,
  },
};

function TypeBadge({ type }: { type: string }) {
  const cfg = TYPE_CONFIG[type] ?? {
    label: type,
    bg: Colors.muted,
    color: Colors.placeholder,
  };
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

function DeltaText({ n }: { n: number }) {
  const isNeg = n < 0;
  const isZero = n === 0;
  return (
    <Text
      style={[
        styles.delta,
        {
          color: isZero ? Colors.subtle : isNeg ? Colors.error : Colors.success,
        },
      ]}
    >
      {isZero ? "—" : n > 0 ? `+${n}` : `${n}`}
    </Text>
  );
}

function LedgerRow({ item }: { item: InventoryLedgerRow }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <View style={styles.rowTop}>
          <Text style={styles.variantName} numberOfLines={1}>
            {item.variantName ?? "Unknown variant"}
          </Text>
          <TypeBadge type={item.type} />
        </View>
        <Text style={styles.locationName} numberOfLines={1}>
          {item.locationName ?? "Unknown location"}
        </Text>
        <Text style={styles.timestamp}>
          {item.createdAt ? (
            <FormattedDateTime date={new Date(item.createdAt)} />
          ) : (
            "—"
          )}
        </Text>
        {item.note && (
          <Text style={styles.note} numberOfLines={2}>
            {item.note}
          </Text>
        )}
      </View>

      <View style={styles.rowRight}>
        <View style={styles.deltaGroup}>
          <Text style={styles.deltaLabel}>Avail</Text>
          <DeltaText n={Number(item.deltaAvailable ?? 0)} />
        </View>
        <View style={styles.deltaGroup}>
          <Text style={styles.deltaLabel}>Rsrv</Text>
          <DeltaText n={Number(item.deltaReserved ?? 0)} />
        </View>
      </View>
    </View>
  );
}

export function StockMovementsScreen() {
  const [tab, setTab] = useState<LedgerTab>("all");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const debouncedSearch = useDebounceValue(search, 400);

  const params = useMemo(
    () => ({
      tab,
      q: debouncedSearch.trim() || undefined,
      limit: 200,
      offset: 0,
    }),
    [tab, debouncedSearch],
  );

  const { data, isLoading, refetch } = useGetLedger(params);
  const rows = data?.rows ?? [];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: InventoryLedgerRow }) => <LedgerRow item={item} />,
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader title="Stock Movements" />

      <View style={styles.tabsWrapper}>
        <FilterChips chips={TABS} value={tab} onChange={setTab} />
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons
            name="search-outline"
            size={16}
            color={Colors.placeholder}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search note or variant..."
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

      {isLoading ? (
        <SkeletonList count={8} RowComponent={SkeletonLedgerRow} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            rows.length === 0 ? styles.emptyContainer : styles.listContent
          }
          ListHeaderComponent={
            rows.length > 0 ? (
              <View style={styles.countRow}>
                <Text style={styles.countText}>
                  {data?.count ?? rows.length} movement
                  {(data?.count ?? rows.length) !== 1 ? "s" : ""}
                </Text>
              </View>
            ) : null
          }
          ListFooterComponent={
            rows.length > 0 ? (
              <View style={styles.endRow}>
                <View style={styles.endLine} />
                <Text style={styles.endText}>
                  {rows.length} movements loaded
                </Text>
                <View style={styles.endLine} />
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons
                name="swap-vertical-outline"
                size={48}
                color={Colors.border}
              />
              <Text style={styles.emptyTitle}>No movements found</Text>
              <Text style={styles.emptySubtitle}>
                {search
                  ? "Try a different search"
                  : tab === "all"
                    ? "Stock movements will appear here"
                    : `No ${tab} movements yet`}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.card },
  tabsWrapper: {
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
  listContent: { paddingBottom: 40 },
  emptyContainer: { flex: 1 },
  countRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  countText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.card,
    gap: 12,
  },
  rowLeft: { flex: 1, gap: 3 },
  rowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  variantName: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
  },
  locationName: { fontSize: 12, color: Colors.placeholder },
  timestamp: { fontSize: 11, color: Colors.subtle },
  note: { fontSize: 11, color: Colors.placeholder, fontStyle: "italic" },
  rowRight: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    flexShrink: 0,
  },
  deltaGroup: { alignItems: "center", gap: 2 },
  deltaLabel: {
    fontSize: 9,
    fontWeight: "700",
    color: Colors.subtle,
    textTransform: "uppercase",
  },
  delta: { fontSize: 14, fontWeight: "700" },
  separator: { height: 1, backgroundColor: Colors.borderFaint },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: "600" },
  endRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 10,
  },
  endLine: { flex: 1, height: 1, backgroundColor: Colors.borderFaint },
  endText: { fontSize: 11, color: Colors.subtle },
  emptyBox: {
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
