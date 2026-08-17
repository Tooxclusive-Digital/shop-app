import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  FlatList,
  Pressable,
} from "react-native";
import { useState, useCallback } from "react";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useListTransfers } from "../hooks/use-transfers";
import { useGetStoreLocations } from "../../core/hooks/use-inventory";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { TransferRow } from "./transfer-row";
import { CreateTransferSheet } from "./create-transfer-sheet";
import { UpdateTransferStatusSheet } from "./update-transfer-status-sheet";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useInventoryPermissions } from "@/features/inventory/hooks/use-inventory-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { Colors } from "@/shared/constants/colors";
import type { TransferListItem } from "../types/transfer.type";
import { router } from "expo-router";
import { SkeletonList, SkeletonTransferRow } from "@/shared/ui/skeleton";

export function TransfersScreen() {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const [refreshing, setRefreshing] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const { permissions } = useAuthPermissions();
  const { canCreateTransfer } = useInventoryPermissions(permissions);
  const [selectedTransfer, setSelectedTransfer] =
    useState<TransferListItem | null>(null);
  const [statusSheetTransfer, setStatusSheetTransfer] =
    useState<TransferListItem | null>(null);

  const { data: transfers = [], isLoading, refetch } = useListTransfers();
  const { data: locations = [] } = useGetStoreLocations(activeStoreId);

  const defaultLocation = locations
    .filter((l) => l.isActive)
    .sort((a, b) => {
      if (a.type === "warehouse" && b.type !== "warehouse") return -1;
      if (b.type === "warehouse" && a.type !== "warehouse") return 1;
      if (a.isPrimary && !b.isPrimary) return -1;
      return 0;
    })[0];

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
          onUpdateStatus={() => setStatusSheetTransfer(item)}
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
          defaultLocation && canCreateTransfer ? (
            <Pressable
              style={styles.headerAddBtn}
              onPress={() => setCreateOpen(true)}
            >
              <Feather name="plus" size={20} color="#fff" />
            </Pressable>
          ) : undefined
        }
      />


      <FlatList
        data={isLoading ? [] : transfers}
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
          transfers.length === 0 && !isLoading
            ? styles.emptyContainer
            : styles.listContent
        }
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          transfers.length > 0 ? (
            <View style={styles.countRow}>
              <Text style={styles.countText}>
                {transfers.length} transfer{transfers.length !== 1 ? "s" : ""}
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          isLoading ? (
            <SkeletonList count={6} RowComponent={SkeletonTransferRow} />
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
              {defaultLocation && canCreateTransfer && (
                <Pressable
                  style={styles.createBtn}
                  onPress={() => setCreateOpen(true)}
                >
                  <Text style={styles.createBtnText}>Create Transfer</Text>
                </Pressable>
              )}
            </View>
          )
        }
      />

      {defaultLocation && (
        <CreateTransferSheet
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          fromLocationId={defaultLocation.locationId}
          fromLocationName={defaultLocation.name}
        />
      )}

      {statusSheetTransfer && (
        <UpdateTransferStatusSheet
          open={!!statusSheetTransfer}
          onClose={() => setStatusSheetTransfer(null)}
          transfer={statusSheetTransfer}
        />
      )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  headerAddBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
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
