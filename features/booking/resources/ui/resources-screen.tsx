import { View, Text, Pressable, StyleSheet, RefreshControl, FlatList } from "react-native";
import { useState, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useResources } from "../hooks/use-resources";
import { ResourceRow } from "./resource-row";
import { ResourceFormSheet } from "./resource-form-sheet";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useResourcePermissions } from "../hooks/use-resource-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { Colors } from "@/shared/constants/colors";
import type { BookingResource } from "../types/resource.type";
import { SkeletonCollectionRow, SkeletonList } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import PlantIllustration from "@/assets/illustrations/plant.svg";

export function ResourcesScreen() {
  const { permissions } = useAuthPermissions();
  const { canCreate: canCreateResource } = useResourcePermissions(permissions);
  const contentWidth = useContentWidth();
  const [refreshing, setRefreshing] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const { data: resources = [], isLoading, refetch } = useResources();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: BookingResource }) => (
      <RowCard>
        <ResourceRow
          resource={item}
          onPress={() =>
            router.push(`/(screens)/bookings/staff/${item.id}/availability` as any)
          }
        />
      </RowCard>
    ),
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        <View style={[styles.contentColumn, contentWidth]}>
          <WashHeader
            title="Staff"
            right={
              canCreateResource ? (
                <Pressable style={styles.addBtn} onPress={() => setCreateOpen(true)}>
                  <Feather name="plus" size={20} color="#fff" />
                </Pressable>
              ) : undefined
            }
          />

          {isLoading ? (
            <SkeletonList count={6} RowComponent={SkeletonCollectionRow} />
          ) : resources.length === 0 ? (
            <EmptyState
              illustration={PlantIllustration}
              title="No staff yet"
              description="Add staff or resources that customers can book"
              primaryAction={
                canCreateResource
                  ? { label: "Add Staff", onPress: () => setCreateOpen(true) }
                  : undefined
              }
            />
          ) : (
            <FlatList
              data={resources}
              keyExtractor={(item) => item.id}
              renderItem={renderItem}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor={Colors.primary}
                />
              }
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              ListHeaderComponent={
                <View style={styles.countRow}>
                  <Text style={styles.countText}>
                    {resources.length} staff member
                    {resources.length !== 1 ? "s" : ""}
                  </Text>
                </View>
              }
            />
          )}

          {/* Mounted only while open, so closing discards its state and
              the next open starts clean — the sheet seeded its fields in
              an effect otherwise. */}
          {createOpen && (
            <ResourceFormSheet open onClose={() => setCreateOpen(false)} />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1 },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: { paddingTop: 10, paddingBottom: 40 },
  countRow: { paddingHorizontal: 16, paddingBottom: 6 },
  countText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
});
