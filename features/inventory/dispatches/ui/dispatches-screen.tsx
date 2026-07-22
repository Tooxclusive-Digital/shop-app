import { View, Text, StyleSheet, RefreshControl, FlatList } from "react-native";
import { useState, useCallback } from "react";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useListDispatches } from "../hooks/use-dispatches";
import { DispatchRow } from "./dispatch-row";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { Colors } from "@/shared/constants/colors";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import SprintingIllustration from "@/assets/illustrations/sprinting.svg";
import type { DispatchListItem, DispatchStatus } from "../types/dispatch.type";

type StatusFilter = DispatchStatus | "all";

const TABS: { label: string; value: StatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Dispatched", value: "dispatched" },
  { label: "Cancelled", value: "cancelled" },
];

export function DispatchesScreen() {
  const contentWidth = useContentWidth();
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
    ({ item }: { item: DispatchListItem }) => (
      <RowCard>
        <DispatchRow dispatch={item} />
      </RowCard>
    ),
    [],
  );

  const pendingCount = dispatches.filter((d) => d.status === "pending").length;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader title="Dispatches" />


      {/* Tabs */}
      <View style={styles.tabsWrapper}>
        <SegmentedTabs
          tabs={TABS}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </View>

      {/* Pending alert */}
      {!isLoading && statusFilter === "all" && pendingCount > 0 && (
        <View style={styles.pendingBar}>
          <Feather name="clock" size={14} color={Colors.warning} />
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
            <EmptyState
              illustration={SprintingIllustration}
              title={
                statusFilter === "pending"
                  ? "No pending dispatches"
                  : "No dispatches found"
              }
              description={
                statusFilter === "pending"
                  ? "When orders are ready to ship, they will appear here"
                  : "No dispatches match the selected filter"
              }
            />
          }
        />
      )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  tabsWrapper: { paddingTop: 10, paddingBottom: 10, paddingHorizontal: 16 },
  pendingBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: Colors.warningLight,
    borderRadius: 12,
  },
  pendingText: { fontSize: 12, fontWeight: "600", color: Colors.warning },
  listContent: { paddingTop: 4, paddingBottom: 40 },
  emptyContainer: { flex: 1 },
  countRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  countText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
});
