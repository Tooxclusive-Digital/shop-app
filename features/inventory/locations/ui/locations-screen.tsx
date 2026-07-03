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
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { useGetLocations, useDeleteLocation } from "../hooks/use-locations";
import { LocationSheet } from "./location-sheet";
import { InventoryLocation } from "../types/location.type";

function LocationRow({
  location,
  onEdit,
  onDelete,
}: {
  location: InventoryLocation;
  onEdit: () => void;
  onDelete: () => void;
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
        <Ionicons
          name={
            location.type === "warehouse"
              ? "cube-outline"
              : "storefront-outline"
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
          <View
            style={[
              styles.statusBadge,
              location.isActive ? styles.activeBadge : styles.inactiveBadge,
            ]}
          >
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
        <Pressable
          onPress={onDelete}
          hitSlop={8}
          style={({ pressed }) => [
            styles.deleteBtn,
            pressed && { opacity: 0.6 },
          ]}
        >
          <Ionicons name="trash-outline" size={16} color={Colors.error} />
        </Pressable>
        <Ionicons name="chevron-forward" size={16} color={Colors.subtle} />
      </View>
    </Pressable>
  );
}

export function LocationsScreen() {
  const {
    data: locations = [],
    isLoading,
    refetch,
    isRefetching,
  } = useGetLocations();
  const deleteMutation = useDeleteLocation();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [selected, setSelected] = useState<InventoryLocation | null>(null);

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
      <ScreenHeader
        title="Locations"
        actionIcon="add-circle-outline"
        onAction={openCreate}
      />

      {isLoading ? (
        <SkeletonList
          count={4}
          RowComponent={() => <SkeletonListRow lines={3} />}
        />
      ) : locations.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="cube-outline" size={48} color={Colors.border} />
          <Text style={styles.emptyTitle}>No locations yet</Text>
          <Text style={styles.emptySub}>
            Create a warehouse or retail location to track inventory.
          </Text>
          <Pressable style={styles.emptyBtn} onPress={openCreate}>
            <Text style={styles.emptyBtnText}>Create location</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={locations}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <LocationRow
              location={item}
              onEdit={() => openEdit(item)}
              onDelete={() => handleDelete(item)}
            />
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  list: { paddingBottom: 40 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    paddingHorizontal: 16,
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
  activeBadge: { backgroundColor: Colors.paidBg },
  inactiveBadge: {
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusText: { fontSize: 10, fontWeight: "700" },
  activeText: { color: Colors.paidText },
  inactiveText: { color: Colors.placeholder },
  rowActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  deleteBtn: { padding: 4 },
  separator: { height: 1, backgroundColor: Colors.borderFaint, marginLeft: 68 },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 32,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: Colors.foreground },
  emptySub: {
    fontSize: 13,
    color: Colors.placeholder,
    textAlign: "center",
    lineHeight: 19,
  },
  emptyBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 11,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  emptyBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  footer: { padding: 16, alignItems: "center" },
  footerText: { fontSize: 12, color: Colors.placeholder },
});
