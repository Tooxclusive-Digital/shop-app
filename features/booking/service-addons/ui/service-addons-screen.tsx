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
  useServiceAddons,
  useReorderServiceAddons,
} from "../hooks/use-service-addons";
import { ServiceAddonRow } from "./service-addon-row";
import { ServiceAddonFormSheet } from "./service-addon-form-sheet";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useServiceAddonPermissions } from "../hooks/use-service-addon-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { Colors } from "@/shared/constants/colors";
import type { ServiceAddon } from "../types/service-addon.type";
import { SkeletonCollectionRow, SkeletonList } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import PlantIllustration from "@/assets/illustrations/plant.svg";

export function ServiceAddonsScreen() {
  const { permissions } = useAuthPermissions();
  const { canCreate: canCreateAddon, canUpdate } =
    useServiceAddonPermissions(permissions);
  const contentWidth = useContentWidth();
  const [formOpen, setFormOpen] = useState(false);
  const [editingAddon, setEditingAddon] = useState<ServiceAddon | undefined>(
    undefined,
  );

  const { data: addons = [], isLoading } = useServiceAddons();
  const {
    mutateAsync: reorderAsync,
    isPending: isReordering,
    canReorder,
  } = useReorderServiceAddons();

  const [localItems, setLocalItems] = useState<ServiceAddon[]>(addons);
  const lastGoodRef = useRef<ServiceAddon[] | null>(null);

  // Mirrors admin's ServiceAddonsReorderList exactly — see the identical
  // comment in service-categories-screen.tsx for why useEffectEvent
  // (rather than a plain closure in useEffect) is what makes this sync
  // safe across the reorder mutation's own query invalidation.
  const syncFromItems = useEffectEvent((nextItems: ServiceAddon[]) => {
    setLocalItems(nextItems);
    lastGoodRef.current = nextItems;
  });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    syncFromItems(addons);
  }, [addons]);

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
    setEditingAddon(undefined);
    setFormOpen(true);
  };

  const openEdit = useCallback((addon: ServiceAddon) => {
    setEditingAddon(addon);
    setFormOpen(true);
  }, []);

  const saveOrder = useCallback(
    async (itemsToSave: ServiceAddon[]) => {
      if (!canReorder) return;

      const sig = itemsToSave.map((x) => x.id).join("|");
      if (sig === lastSavedSigRef.current) return;

      try {
        const payloadItems = itemsToSave.map((a, idx) => ({
          addonId: a.id,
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
    ({ item, drag, isActive }: RenderItemParams<ServiceAddon>) => (
      <ScaleDecorator>
        <RowCard style={isActive ? styles.rowDragging : undefined}>
          <ServiceAddonRow
            addon={item}
            onPress={() => openEdit(item)}
            leading={
              canUpdate ? (
                <View style={styles.dragHandle} onTouchStart={drag} hitSlop={8}>
                  <Feather name="menu" size={18} color={Colors.placeholder} />
                </View>
              ) : undefined
            }
          />
        </RowCard>
      </ScaleDecorator>
    ),
    [canUpdate, openEdit],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        <View style={[styles.contentColumn, contentWidth]}>
          <WashHeader
            title="Add-ons"
            right={
              canCreateAddon ? (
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
              title="No add-ons yet"
              description="Create add-ons customers can attach to a booking"
              primaryAction={
                canCreateAddon
                  ? { label: "Create Add-on", onPress: openCreate }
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
                    {localItems.length} add-on{localItems.length !== 1 ? "s" : ""}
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

          {/* Keyed per record and mounted only while open: remounting is
              what makes the form a fresh read of `addon` rather than a
              sync that could land on top of something already typed. */}
          {formOpen && (
            <ServiceAddonFormSheet
              key={editingAddon?.id ?? "new"}
              open
              onClose={() => setFormOpen(false)}
              addon={editingAddon}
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
