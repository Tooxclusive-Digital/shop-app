import { View, Text, StyleSheet, RefreshControl, FlatList } from "react-native";
import { useState, useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useListDispatches } from "../hooks/use-dispatches";
import { DispatchRow } from "./dispatch-row";
import { FilterChips } from "@/shared/ui/filter-chips";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { Colors } from "@/shared/constants/colors";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import type { DispatchListItem, DispatchStatus } from "../types/dispatch.type";

type StatusFilter = DispatchStatus | "all";

const TABS: { label: string; value: StatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Dispatched", value: "dispatched" },
  { label: "Cancelled", value: "cancelled" },
];

export function DispatchesScreen() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [refreshing, setRefreshing] = useState(false);

  const {
    data: dispatches = [],
    isLoading,
    refetch,
  } = useListDispatches(statusFilter === "all" ? undefined : statusFilter);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: DispatchListItem }) => <DispatchRow dispatch={item} />,
    [],
  );

  const pendingCount = dispatches.filter((d) => d.status === "pending").length;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader title="Dispatches" />

      {/* Tabs */}
      <View style={styles.tabsWrapper}>
        <FilterChips
          chips={TABS}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </View>

      {/* Pending alert */}
      {!isLoading && statusFilter === "all" && pendingCount > 0 && (
        <View style={styles.pendingBar}>
          <Ionicons name="time-outline" size={14} color={Colors.warning} />
          <Text style={styles.pendingText}>
            {pendingCount} order{pendingCount !== 1 ? "s" : ""} awaiting
            dispatch confirmation
          </Text>
        </View>
      )}

      {isLoading ? (
        <SkeletonList
          count={6}
          RowComponent={() => <SkeletonListRow lines={3} />}
        />
      ) : (
        <FlatList
          data={dispatches}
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
          contentContainerStyle={
            dispatches.length === 0 ? styles.emptyContainer : styles.listContent
          }
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            dispatches.length > 0 ? (
              <View style={styles.countRow}>
                <Text style={styles.countText}>
                  {dispatches.length} dispatch
                  {dispatches.length !== 1 ? "es" : ""}
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="cube-outline" size={48} color={Colors.border} />
              <Text style={styles.emptyTitle}>
                {statusFilter === "pending"
                  ? "No pending dispatches"
                  : "No dispatches found"}
              </Text>
              <Text style={styles.emptySubtitle}>
                {statusFilter === "pending"
                  ? "When orders are ready to ship, they will appear here"
                  : "No dispatches match the selected filter"}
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
  pendingBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Colors.warningLight,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  pendingText: { fontSize: 12, fontWeight: "600", color: Colors.warning },
  listContent: { paddingBottom: 40 },
  emptyContainer: { flex: 1 },
  countRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  countText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  separator: { height: 1, backgroundColor: Colors.borderFaint },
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
