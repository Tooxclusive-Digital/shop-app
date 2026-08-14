import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Alert,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useCallback } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useInventoryPermissions } from "@/features/inventory/hooks/use-inventory-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { useGetLocations, useDeleteLocation } from "../hooks/use-locations";
import { LocationSheet } from "./location-sheet";
import { InventoryLocation } from "../types/location.type";
import { EmptyState } from "@/shared/ui/empty-state";
import DogJumpIllustration from "@/assets/illustrations/dog-jump.svg";

function LocationRow({
  location,
  onEdit,
  onDelete,
}: {
  location: InventoryLocation;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const address = [location.city, location.region, location.country]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onEdit}
    >
      <View
        style={[
          styles.typeIcon,
          {
            backgroundColor:
              location.type === "warehouse" ? Colors.primaryLight : "#f0fdf4",
          },
        ]}
      >
        <Feather
          name={
            location.type === "warehouse"
              ? "box"
              : "shopping-bag"
          }
          size={18}
          color={location.type === "warehouse" ? Colors.primary : "#16a34a"}
        />
      </View>

      <View style={styles.rowContent}>
        <View style={styles.rowTop}>
          <Text style={styles.rowName} numberOfLines={1}>
            {location.name}
          </Text>
          <View style={styles.statusBadge}>
            <Text
              style={[
                styles.statusText,
                location.isActive ? styles.activeText : styles.inactiveText,
              ]}
            >
              {location.isActive ? "Active" : "Inactive"}
            </Text>
          </View>
        </View>

        {location.code && <Text style={styles.rowCode}>{location.code}</Text>}
        {address ? (
          <Text style={styles.rowAddress} numberOfLines={1}>
            {address}
          </Text>
        ) : null}
      </View>

      <View style={styles.rowActions}>
        {onDelete && (
        <Pressable
          onPress={onDelete}
          hitSlop={8}
          style={({ pressed }) => [
            styles.deleteBtn,
            pressed && { opacity: 0.6 },
          ]}
        >
          <Feather name="trash-2" size={16} color={Colors.error} />
        </Pressable>
        )}
        <Feather name="chevron-right" size={16} color={Colors.subtle} />
      </View>
    </Pressable>
  );
}

export function LocationsScreen() {
  const contentWidth = useContentWidth();
  const {
    data: locations = [],
    isLoading,
    refetch,
    isRefetching,
  } = useGetLocations();
  const deleteMutation = useDeleteLocation();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [selected, setSelected] = useState<InventoryLocation | null>(null);

  const { permissions } = useAuthPermissions();
  const { canCreateLocation, canUpdateLocation, canDeleteLocation } =
    useInventoryPermissions(permissions);

  const openCreate = () => {
    setSelected(null);
    setSheetOpen(true);
  };
  const openEdit = (loc: InventoryLocation) => {
    setSelected(loc);
    setSheetOpen(true);
  };

  const handleDelete = (loc: InventoryLocation) => {
    Alert.alert(
      "Delete location",
      `Delete "${loc.name}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteMutation.mutate(loc.id),
        },
      ],
    );
  };

  const onRefresh = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader
        title="Locations"
        right={
          canCreateLocation ? (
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
      ) : locations.length === 0 ? (
        <EmptyState
          illustration={DogJumpIllustration}
          title="No locations yet"
          description="Create a warehouse or retail location to track inventory."
          primaryAction={
            canCreateLocation
              ? { label: "Create location", onPress: openCreate }
              : undefined
          }
        />
      ) : (
        <FlatList
          data={locations}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <RowCard>
              <LocationRow
                location={item}
                onEdit={canUpdateLocation ? () => openEdit(item) : undefined}
                onDelete={canDeleteLocation ? () => handleDelete(item) : undefined}
              />
            </RowCard>
          )}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                {locations.length} location{locations.length !== 1 ? "s" : ""}
              </Text>
            </View>
          }
        />
      )}

      <LocationSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        location={selected}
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
  list: { paddingTop: 4, paddingBottom: 40 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  rowPressed: { backgroundColor: Colors.muted },
  typeIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  rowContent: { flex: 1, gap: 2 },
  rowTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowName: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    flex: 1,
  },
  rowCode: { fontSize: 11, color: Colors.placeholder, fontFamily: "monospace" },
  rowAddress: { fontSize: 12, color: Colors.placeholder },
  statusBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: "600" },
  activeText: { color: Colors.paidText },
  inactiveText: { color: Colors.placeholder },
  rowActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  deleteBtn: { padding: 4 },
  footer: { padding: 16, alignItems: "center" },
  footerText: { fontSize: 12, color: Colors.placeholder },
});
