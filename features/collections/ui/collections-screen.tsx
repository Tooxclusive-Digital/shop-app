import { View, Text, Pressable, StyleSheet, RefreshControl, FlatList } from "react-native";
import { useState, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useGetCollections } from "../hooks/use-collections";
import { CollectionRow } from "./collection-row";
import { CreateCollectionSheet } from "./create-collection-sheet";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useCollectionPermissions } from "../hooks/use-collection-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { Colors } from "@/shared/constants/colors";
import type { Collection } from "../types/collection.type";
import { router } from "expo-router";
import { SkeletonCollectionRow, SkeletonList } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import PlantIllustration from "@/assets/illustrations/plant.svg";

export function CollectionsScreen() {
  const { permissions } = useAuthPermissions();
  const { canCreate: canCreateCollection } = useCollectionPermissions(permissions);
  const contentWidth = useContentWidth();
  const [refreshing, setRefreshing] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const { data: collections = [], isLoading, refetch } = useGetCollections();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: Collection }) => (
      <RowCard>
        <CollectionRow
          collection={item}
          onPress={() =>
            router.push(`/(screens)/collections/${item.id}` as any)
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
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="Collections"
          right={
            canCreateCollection ? (
              <Pressable
                style={styles.addBtn}
                onPress={() => setCreateOpen(true)}
              >
                <Feather name="plus" size={20} color="#fff" />
              </Pressable>
            ) : undefined
          }
        />

        {isLoading ? (
          <SkeletonList count={6} RowComponent={SkeletonCollectionRow} />
        ) : collections.length === 0 ? (
          <EmptyState
            illustration={PlantIllustration}
            title="No collections yet"
            description="Create collections to organize your products"
            primaryAction={
              canCreateCollection
                ? {
                    label: "Create Collection",
                    onPress: () => setCreateOpen(true),
                  }
                : undefined
            }
          />
        ) : (
          <FlatList
            data={collections}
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
                  {collections.length} collection
                  {collections.length !== 1 ? "s" : ""}
                </Text>
              </View>
            }
          />
        )}

        <CreateCollectionSheet
          open={createOpen}
          onClose={() => setCreateOpen(false)}
        />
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
  countRow: {
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  countText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
});
