import {
  View,
  Text,
  Pressable,
  StyleSheet,
  RefreshControl,
  FlatList,
  Alert,
} from "react-native";
import { useState, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import {
  useServiceCategories,
  useDeleteServiceCategory,
} from "../hooks/use-service-categories";
import { ServiceCategoryRow } from "./service-category-row";
import { CreateCategorySheet } from "./create-category-sheet";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useServiceCategoryPermissions } from "../hooks/use-service-category-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { Colors } from "@/shared/constants/colors";
import type { ServiceCategory } from "../types/service-category.type";
import { SkeletonCollectionRow, SkeletonList } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import PlantIllustration from "@/assets/illustrations/plant.svg";

// Row wrapper that owns the delete mutation for its specific category id —
// keeps hook usage at a stable per-row call site rather than calling a
// mutation hook dynamically from inside a callback.
function CategoryListRow({
  category,
  canUpdate,
  canDelete,
  onEdit,
}: {
  category: ServiceCategory;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (category: ServiceCategory) => void;
}) {
  const deleteCategory = useDeleteServiceCategory(category.id);

  const handleDelete = () => {
    Alert.alert(
      "Delete Category",
      `"${category.name}" will be deleted permanently. Services in this category will become uncategorized.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteCategory.mutateAsync();
            } catch (e: any) {
              Alert.alert(
                "Error",
                getApiErrorMessage(e) ?? "Could not delete — please try again.",
              );
            }
          },
        },
      ],
    );
  };

  return (
    <RowCard>
      <ServiceCategoryRow
        category={category}
        onPress={() => (canUpdate ? onEdit(category) : undefined)}
        trailing={
          canDelete ? (
            <Pressable
              style={styles.deleteBtn}
              onPress={handleDelete}
              hitSlop={8}
            >
              <Feather name="trash-2" size={16} color={Colors.error} />
            </Pressable>
          ) : undefined
        }
      />
    </RowCard>
  );
}

export function ServiceCategoriesScreen() {
  const { permissions } = useAuthPermissions();
  const { canCreate, canUpdate, canDelete } =
    useServiceCategoryPermissions(permissions);
  const contentWidth = useContentWidth();
  const [refreshing, setRefreshing] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<
    ServiceCategory | undefined
  >(undefined);

  const { data: categories = [], isLoading, refetch } = useServiceCategories();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const openCreate = () => {
    setEditingCategory(undefined);
    setSheetOpen(true);
  };

  const openEdit = useCallback((category: ServiceCategory) => {
    setEditingCategory(category);
    setSheetOpen(true);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: ServiceCategory }) => (
      <CategoryListRow
        category={item}
        canUpdate={canUpdate}
        canDelete={canDelete}
        onEdit={openEdit}
      />
    ),
    [canUpdate, canDelete, openEdit],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        <View style={[styles.contentColumn, contentWidth]}>
          <WashHeader
            title="Service Categories"
            right={
              canCreate ? (
                <Pressable style={styles.addBtn} onPress={openCreate}>
                  <Feather name="plus" size={20} color="#fff" />
                </Pressable>
              ) : undefined
            }
          />

          {isLoading ? (
            <SkeletonList count={6} RowComponent={SkeletonCollectionRow} />
          ) : categories.length === 0 ? (
            <EmptyState
              illustration={PlantIllustration}
              title="No categories yet"
              description="Create categories to organize your bookable services"
              primaryAction={
                canCreate
                  ? { label: "Create Category", onPress: openCreate }
                  : undefined
              }
            />
          ) : (
            <FlatList
              data={categories}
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
                    {categories.length} categor
                    {categories.length !== 1 ? "ies" : "y"}
                  </Text>
                </View>
              }
            />
          )}

          <CreateCategorySheet
            open={sheetOpen}
            onClose={() => setSheetOpen(false)}
            category={editingCategory}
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
  countRow: { paddingHorizontal: 16, paddingBottom: 6 },
  countText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  deleteBtn: { padding: 2 },
});
