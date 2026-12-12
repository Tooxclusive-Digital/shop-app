import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  FlatList,
  Pressable,
} from "react-native";
import { useState, useCallback, useMemo } from "react";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useListTransfers } from "../hooks/use-transfers";
import { useGetStoreLocations } from "../../core/hooks/use-inventory";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { TransferRow } from "./transfer-row";
import { usePersonLocations } from "@/shared/hooks/use-person-locations";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useInventoryPermissions } from "@/features/inventory/hooks/use-inventory-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { ReportsShortcut } from "@/features/reports/ui/reports-shortcut";
import { RowCard } from "@/shared/ui/row-card";
import { Colors } from "@/shared/constants/colors";
import type { TransferListItem } from "../types/transfer.type";
import { router } from "expo-router";
import { SkeletonList, SkeletonTransferRow } from "@/shared/ui/skeleton";
import { NewButton } from "@/shared/ui/new-button";
import { FilterTabs, type FilterTab } from "@/shared/ui/filter-tabs";
import { inTransferView, type TransferView } from "../lib/transfer-steps";

// What's on the road, how transfers went, where stock went overall, then
// what to move next.
const TRANSFER_REPORTS = [
  "stock_in_transit",
  "transfer_summary",
  "stock_period",
  "stock_rebalance",
];

export function TransfersScreen() {
  const contentWidth = useContentWidth();
  const { activeStoreId, allLocations, storeLocations } = useStoreScope();
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState<TransferView>("all");
  // New transfer is its own page now (it was a tall sheet).
  const openNew = () =>
    router.push("/(screens)/inventory/transfers/new" as any);
  // A Sales Lead asks for stock instead (admin #180).
  const openRequest = () =>
    router.push("/(screens)/inventory/transfers/request" as any);
  const { permissions } = useAuthPermissions();
  const { canCreateTransfer, canRequestTransfer } =
    useInventoryPermissions(permissions);

  const { data: transfers = [], isLoading, refetch } = useListTransfers();

  // Incoming and outgoing are this person's: to or from where they work.
  const tabs = useMemo<FilterTab<TransferView>[]>(() => {
    const worksAt = (id: string) =>
      allLocations || storeLocations.some((l) => l.id === id);
    const count = (v: TransferView) =>
      transfers.filter((t) => inTransferView(v, t, worksAt)).length;
    return [
      { value: "all", label: "All" },
      { value: "requests", label: "Requests", count: count("requests") },
      { value: "incoming", label: "Incoming", count: count("incoming") },
      { value: "outgoing", label: "Outgoing", count: count("outgoing") },
      { value: "in_transit", label: "In transit", count: count("in_transit") },
    ];
  }, [transfers, allLocations, storeLocations]);
  const shown = useMemo(() => {
    const worksAt = (id: string) =>
      allLocations || storeLocations.some((l) => l.id === id);
    return transfers.filter((t) => inTransferView(view, t, worksAt));
  }, [transfers, view, allLocations, storeLocations]);
  const { data: locations = [] } = useGetStoreLocations(activeStoreId);

  const activeLocations = locations
    .filter((l) => l.isActive)
    .sort((a, b) => {
      if (a.type === "warehouse" && b.type !== "warehouse") return -1;
      if (b.type === "warehouse" && a.type !== "warehouse") return 1;
      if (a.isPrimary && !b.isPrimary) return -1;
      return 0;
    });
  // A transfer goes from where the person works, starting where they're
  // working now (docs/location-access). None of theirs here: no New.
  const { mine, preferredId } = usePersonLocations(
    activeLocations,
    (l) => l.locationId,
  );
  const defaultLocation =
    mine.find((l) => l.locationId === preferredId) ?? mine[0];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: TransferListItem }) => (
      <RowCard>
        <TransferRow
          transfer={item}
          onPress={() =>
            router.push(`/(screens)/inventory/transfers/${item.id}` as any)
          }
        />
      </RowCard>
    ),
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader
        title="Transfers"
        right={
          <View style={styles.headerActions}>
            <ReportsShortcut keys={TRANSFER_REPORTS} />
            {defaultLocation && canCreateTransfer ? (
              <NewButton onPress={openNew} accessibilityLabel="New transfer" />
            ) : defaultLocation && canRequestTransfer ? (
              <NewButton
                onPress={openRequest}
                label="Request"
                accessibilityLabel="Request stock"
              />
            ) : null}
          </View>
        }
      />
      {transfers.length > 0 ? (
        <FilterTabs tabs={tabs} value={view} onChange={setView} />
      ) : null}


      <FlatList
        data={isLoading ? [] : shown}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
        contentContainerStyle={
          shown.length === 0 && !isLoading
            ? styles.emptyContainer
            : styles.listContent
        }
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          shown.length > 0 ? (
            <View style={styles.countRow}>
              <Text style={styles.countText}>
                {shown.length} transfer{shown.length !== 1 ? "s" : ""}
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          isLoading ? (
            <SkeletonList count={6} RowComponent={SkeletonTransferRow} />
          ) : transfers.length > 0 ? (
            <Text style={styles.noneInView}>Nothing here right now.</Text>
          ) : (
            <View style={styles.emptyBox}>
              <Feather
                name="git-pull-request"
                size={48}
                color={Colors.border}
              />
              <Text style={styles.emptyTitle}>No transfers yet</Text>
              <Text style={styles.emptySubtitle}>
                Create a transfer to move stock between locations
              </Text>
              {defaultLocation && canCreateTransfer ? (
                <Pressable style={styles.createBtn} onPress={openNew}>
                  <Text style={styles.createBtnText}>Create transfer</Text>
                </Pressable>
              ) : defaultLocation && canRequestTransfer ? (
                <Pressable style={styles.createBtn} onPress={openRequest}>
                  <Text style={styles.createBtnText}>Request stock</Text>
                </Pressable>
              ) : null}
            </View>
          )
        }
      />


      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: "row", alignItems: "center", gap: 4 },
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  listContent: { paddingTop: 4, paddingBottom: 40 },
  emptyContainer: { flex: 1 },
  countRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  countText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyBox: {
    flex: 1,
    paddingTop: 80,
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 32,
  },
  noneInView: {
    padding: 16,
    fontSize: 14,
    color: Colors.foregroundMuted,
  },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.placeholder,
    textAlign: "center",
  },
  createBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  createBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
});
