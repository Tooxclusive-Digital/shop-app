import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import DraggableFlatList, {
  RenderItemParams,
  ScaleDecorator,
} from "react-native-draggable-flatlist";
import {
  useServiceCategories,
  useDeleteServiceCategory,
  useReorderServiceCategories,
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
  drag,
  isActive,
}: {
  category: ServiceCategory;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (category: ServiceCategory) => void;
  drag: () => void;
  isActive: boolean;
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
    <ScaleDecorator>
      <RowCard style={isActive ? styles.rowDragging : undefined}>
        <ServiceCategoryRow
          category={category}
          onPress={() => (canUpdate ? onEdit(category) : undefined)}
          leading={
            canUpdate ? (
              <View style={styles.dragHandle} onTouchStart={drag} hitSlop={8}>
                <Feather name="menu" size={18} color={Colors.placeholder} />
              </View>
            ) : undefined
          }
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
    </ScaleDecorator>
  );
}

export function ServiceCategoriesScreen() {
  const { permissions } = useAuthPermissions();
  const { canCreate, canUpdate, canDelete } =
    useServiceCategoryPermissions(permissions);
  const contentWidth = useContentWidth();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<
    ServiceCategory | undefined
  >(undefined);

  const { data: categories = [], isLoading } = useServiceCategories();
  const {
    mutateAsync: reorderAsync,
    isPending: isReordering,
    canReorder,
  } = useReorderServiceCategories();

  const [localItems, setLocalItems] = useState<ServiceCategory[]>(categories);
  const lastGoodRef = useRef<ServiceCategory[] | null>(null);

  // Mirrors admin's ServiceCategoriesReorderList exactly: useEffectEvent
  // lets this read `categories` reactively (re-runs whenever the query
  // result changes — initial load, refetch after create/delete) while
  // its own setLocalItems call does NOT re-trigger the effect, unlike a
  // plain function closed over in a normal useEffect. That distinction
  // is what a naive "useEffect + setState" version gets wrong: the
  // reorder mutation's onSuccess invalidates this same query, so a
  // normal effect fires again right after a drag and snaps the list
  // back mid-gesture, leaving DraggableFlatList's internal item state
  // desynced from what's rendered — which is why a first drag can work
  // and the next one on the same list silently doesn't.
  const syncFromItems = useEffectEvent((nextItems: ServiceCategory[]) => {
    setLocalItems(nextItems);
    lastGoodRef.current = nextItems;
  });

  // syncFromItems is a useEffectEvent; its setState calls are intentionally
  // exempt from react-hooks/set-state-in-effect (same pattern already in
  // use in admin's identical ServiceCategoriesReorderList, where this
  // rule doesn't flag it).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    syncFromItems(categories);
  }, [categories]);

  const lastSavedSigRef = useRef<string>("");
  const signature = useMemo(
    () => localItems.map((x) => x.id).join("|"),
    [localItems],
  );

  useEffect(() => {
    if (!lastSavedSigRef.current && signature) {
      lastSavedSigRef.current = signature;
    }
  }, [signature]);

  const openCreate = () => {
    setEditingCategory(undefined);
    setSheetOpen(true);
  };

  const openEdit = useCallback((category: ServiceCategory) => {
    setEditingCategory(category);
    setSheetOpen(true);
  }, []);

  const saveOrder = useCallback(
    async (itemsToSave: ServiceCategory[]) => {
      if (!canReorder) return;

      const sig = itemsToSave.map((x) => x.id).join("|");
      if (sig === lastSavedSigRef.current) return;

      try {
        const payloadItems = itemsToSave.map((c, idx) => ({
          categoryId: c.id,
          sortOrder: idx,
        }));

        lastGoodRef.current = itemsToSave;
        await reorderAsync(payloadItems);
        lastSavedSigRef.current = sig;
      } catch (e: any) {
        if (lastGoodRef.current) setLocalItems(lastGoodRef.current);
        Alert.alert(
          "Error",
          getApiErrorMessage(e) ?? "Could not save the new order — please try again.",
        );
      }
    },
    [canReorder, reorderAsync],
  );

  const renderItem = useCallback(
    ({ item, drag, isActive }: RenderItemParams<ServiceCategory>) => (
      <CategoryListRow
        category={item}
        canUpdate={canUpdate}
        canDelete={canDelete}
        onEdit={openEdit}
        drag={drag}
        isActive={isActive}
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
          ) : localItems.length === 0 ? (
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
            <DraggableFlatList
              data={localItems}
              keyExtractor={(item) => item.id}
              renderItem={renderItem}
              onDragEnd={({ data }) => {
                setLocalItems(data);
                saveOrder(data);
              }}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              ListHeaderComponent={
                <View style={styles.countRow}>
                  <Text style={styles.countText}>
                    {localItems.length} categor
                    {localItems.length !== 1 ? "ies" : "y"}
                  </Text>
                  {canUpdate && (
                    <Text style={styles.countHint}>
                      {!canReorder
                        ? ""
                        : isReordering
                          ? "Saving…"
                          : "Hold & drag to reorder"}
                    </Text>
                  )}
                </View>
              }
            />
          )}

          {sheetOpen && (
            <CreateCategorySheet
              key={editingCategory?.id ?? "new"}
              open
              onClose={() => setSheetOpen(false)}
              category={editingCategory}
            />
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
  countRow: {
    paddingHorizontal: 16,
    paddingBottom: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  countText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  countHint: { fontSize: 11, color: Colors.placeholder },
  deleteBtn: { padding: 2 },
  dragHandle: { padding: 4 },
  rowDragging: {
    backgroundColor: Colors.primaryLight,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
});
