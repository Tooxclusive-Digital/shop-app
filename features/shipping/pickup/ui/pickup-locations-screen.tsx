import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Alert,
} from "react-native";
import { useState, useCallback } from "react";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useGetPickupLocations,
  useCreatePickupLocation,
  useUpdatePickupLocation,
  useDeletePickupLocation,
} from "../hooks/use-pickup-locations";
import { PickupLocationSheet } from "./pickup-location-sheet";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useShippingPermissions } from "@/features/shipping/hooks/use-shipping-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { Colors } from "@/shared/constants/colors";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import type { PickupLocation } from "../types/pickup-location.type";
import SelfieIllustration from "@/assets/illustrations/selfie.svg";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

function PickupRow({
  item,
  onEdit,
  onDelete,
}: {
  item: PickupLocation;
  onEdit: () => void;
  onDelete?: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onEdit}
    >
      <View style={styles.rowLeft}>
        <View style={styles.rowTop}>
          <Text style={styles.rowName} numberOfLines={1}>
            {item.name}
          </Text>
          <View style={styles.statusBadge}>
            <Text
              style={[
                styles.statusText,
                { color: item.isActive ? Colors.paidText : Colors.placeholder },
              ]}
            >
              {item.isActive ? "Active" : "Inactive"}
            </Text>
          </View>
        </View>

        {item.state && (
          <Text style={styles.rowMeta}>{item.state.replace(/_/g, " ")}</Text>
        )}
        {item.address1 && (
          <Text style={styles.rowAddress} numberOfLines={1}>
            {item.address1}
          </Text>
        )}
        {item.inventoryName && (
          <Text style={styles.rowInventory}>Origin: {item.inventoryName}</Text>
        )}
      </View>

      <View style={styles.rowActions}>
        <Pressable style={styles.editBtn} onPress={onEdit} hitSlop={8}>
          <Feather name="edit-2" size={16} color={Colors.primary} />
        </Pressable>
        {onDelete && (
          <Pressable style={styles.deleteBtn} onPress={onDelete} hitSlop={8}>
            <Feather name="trash-2" size={16} color={Colors.error} />
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

export function PickupLocationsScreen() {
  const { permissions } = useAuthPermissions();
  const { canCreate: canCreateShipping, canDelete: canDeleteShipping } =
    useShippingPermissions(permissions);
  const contentWidth = useContentWidth();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [selected, setSelected] = useState<PickupLocation | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { data: locations = [], isLoading, refetch } = useGetPickupLocations();
  const createMut = useCreatePickupLocation();
  const updateMut = useUpdatePickupLocation();
  const deleteMut = useDeletePickupLocation();

  const isSubmitting = createMut.isPending || updateMut.isPending;

  const openCreate = () => {
    setMode("create");
    setSelected(null);
    setSheetOpen(true);
  };

  const openEdit = (item: PickupLocation) => {
    setMode("edit");
    setSelected(item);
    setSheetOpen(true);
  };

  const handleDelete = (item: PickupLocation) => {
    Alert.alert(
      "Delete Pickup Location",
      `Delete "${item.name}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteMut.mutateAsync(item.id);
            } catch (e: any) {
              Alert.alert("Error", getApiErrorMessage(e) ?? "Could not delete — please try again.");
            }
          },
        },
      ],
    );
  };

  const handleSubmit = async (values: any) => {
    if (mode === "create") {
      await createMut.mutateAsync(values);
    } else if (selected) {
      await updateMut.mutateAsync({ id: selected.id, input: values });
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: PickupLocation }) => (
      <RowCard>
        <PickupRow
          item={item}
          onEdit={() => openEdit(item)}
          onDelete={canDeleteShipping ? () => handleDelete(item) : undefined}
        />
      </RowCard>
    ),
    [canDeleteShipping],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader
        title="Pickup Locations"
        right={
          canCreateShipping ? (
            <Pressable style={styles.headerAddBtn} onPress={openCreate}>
              <Feather name="plus" size={20} color="#fff" />
            </Pressable>
          ) : undefined
        }
      />


      {isLoading ? (
        <SkeletonList
          count={4}
          RowComponent={() => <SkeletonListRow lines={3} />}
        />
      ) : (
        <FlatList
          data={locations}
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
            locations.length === 0 ? styles.emptyContainer : styles.listContent
          }
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            locations.length > 0 ? (
              <View style={styles.countRow}>
                <Text style={styles.countText}>
                  {locations.length} location{locations.length !== 1 ? "s" : ""}
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              illustration={SelfieIllustration}
              title="No pickup locations"
              description="Add a pickup location to enable pickup checkout"
              primaryAction={
                canCreateShipping
                  ? { label: "Add Pickup Location", onPress: openCreate }
                  : undefined
              }
            />
          }
        />
      )}

      <PickupLocationSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        mode={mode}
        initialValues={selected}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
      />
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
  },
  countText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  rowPressed: { backgroundColor: Colors.muted },
  rowLeft: { flex: 1, gap: 3 },
  rowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  rowName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  rowMeta: { fontSize: 12, color: Colors.placeholder },
  rowAddress: { fontSize: 12, color: Colors.placeholder },
  rowInventory: { fontSize: 11, color: Colors.subtle, fontStyle: "italic" },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 11, fontWeight: "600" },
  rowActions: { flexDirection: "row", gap: 8, alignItems: "center" },
  editBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.errorLight,
    borderWidth: 1,
    borderColor: "#fecaca",
    alignItems: "center",
    justifyContent: "center",
  },
});
