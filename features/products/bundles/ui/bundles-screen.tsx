import {
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
  Pressable,
  Image,
  Alert,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useMemo, useCallback } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useGetBundles, useDeleteBundle } from "../hooks/use-bundles";
import { SkeletonList, SkeletonOrderRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import type { BundleListRow } from "../types/bundle.type";
import UnboxingIllustration from "@/assets/illustrations/unboxing.svg";

function BundleRow({
  bundle,
  onPress,
  onDelete,
}: {
  bundle: BundleListRow;
  onPress: () => void;
  onDelete: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onPress}
      onLongPress={onDelete}
    >
      <View style={styles.thumb}>
        {bundle.imageUrl ? (
          <Image source={{ uri: bundle.imageUrl }} style={styles.thumbImg} />
        ) : (
          <Feather name="box" size={22} color={Colors.placeholder} />
        )}
      </View>
      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>
          {bundle.name}
        </Text>
        <Text style={styles.meta}>
          {bundle.variantCount ?? 0} item{bundle.variantCount !== 1 ? "s" : ""}
        </Text>
      </View>
      <Feather name="chevron-right" size={18} color={Colors.subtle} />
    </Pressable>
  );
}

function BundlesScreenInner() {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const debouncedSearch = useDebounceValue(search, 400);
  const deleteMutation = useDeleteBundle();

  const { data, isLoading, refetch } = useGetBundles(
    activeStoreId,
    debouncedSearch,
    {
      limit: 500,
      offset: 0,
    },
  );
  const bundles = data?.rows ?? [];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleDelete = useCallback(
    (bundle: BundleListRow) => {
      Alert.alert(
        "Delete bundle",
        `Delete "${bundle.name}"? This cannot be undone.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: () => deleteMutation.mutate(bundle.id),
          },
        ],
      );
    },
    [deleteMutation],
  );

  const renderItem = useCallback(
    ({ item }: { item: BundleListRow }) => (
      <RowCard>
        <BundleRow
          bundle={item}
          onPress={() =>
            router.push(`/(screens)/products/bundles/${item.id}` as any)
          }
          onDelete={() => handleDelete(item)}
        />
      </RowCard>
    ),
    [handleDelete],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="Bundles"
          right={
            <Pressable
              style={styles.addBtn}
              onPress={() =>
                router.push("/(screens)/products/bundles/new" as any)
              }
            >
              <Feather name="plus" size={20} color="#fff" />
            </Pressable>
          }
        />
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color={Colors.placeholder} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search bundles…"
              placeholderTextColor={Colors.placeholder}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} hitSlop={8}>
                <Feather name="x-circle" size={16} color={Colors.placeholder} />
              </Pressable>
            )}
          </View>
        </View>

        {isLoading ? (
          <SkeletonList count={6} RowComponent={SkeletonOrderRow} />
        ) : bundles.length === 0 ? (
          <EmptyState
            illustration={UnboxingIllustration}
            title="No bundles yet"
            description="Combine products into a bundle with a special price."
            primaryAction={
              !search
                ? {
                    label: "Create Bundle",
                    onPress: () =>
                      router.push("/(screens)/products/bundles/new" as any),
                  }
                : undefined
            }
          />
        ) : (
          <FlatList
            data={bundles}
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
          />
        )}
      </View>
        </View>
    </SafeAreaView>
  );
}

export function BundlesScreen() {
  return (
    <PlanScreenGate feature="bundles" featureName="Bundles">
      <BundlesScreenInner />
    </PlanScreenGate>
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
  searchRow: { paddingHorizontal: 16, paddingBottom: 10 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  listContent: { paddingTop: 10, paddingBottom: 40 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  rowPressed: { backgroundColor: Colors.muted },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    flexShrink: 0,
  },
  thumbImg: { width: "100%", height: "100%" },
  content: { flex: 1, gap: 4 },
  name: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  meta: { fontSize: 14, color: Colors.foreground },
});
