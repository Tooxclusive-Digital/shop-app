import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  FlatList,
} from "react-native";
import { useState, useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetCollections } from "../hooks/use-collections";
import { CollectionRow } from "./collection-row";
import { CreateCollectionSheet } from "./create-collection-sheet";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { Colors } from "@/shared/constants/colors";
import type { Collection } from "../types/collection.type";
import { router } from "expo-router";
import { SkeletonCollectionRow, SkeletonList } from "@/shared/ui/skeleton";

export function CollectionsScreen() {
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
      <CollectionRow
        collection={item}
        onPress={() => router.push(`/(screens)/collections/${item.id}` as any)}
      />
    ),
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <ScreenHeader
          title="Collections"
          onAction={() => setCreateOpen(true)}
        />

        {isLoading ? (
          <SkeletonList count={6} RowComponent={SkeletonCollectionRow} />
        ) : collections.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="pricetag-outline" size={48} color={Colors.border} />
            <Text style={styles.emptyTitle}>No collections yet</Text>
            <Text style={styles.emptySubtitle}>
              Create collections to organize your products
            </Text>
          </View>
        ) : (
          <FlatList
            data={collections}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.card },
  container: { flex: 1, backgroundColor: Colors.card },
  listContent: { paddingBottom: 40 },
  countRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  countText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  separator: { height: 1, backgroundColor: Colors.borderFaint, marginLeft: 76 },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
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
