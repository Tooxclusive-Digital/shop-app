import { View, Text, Pressable, StyleSheet, RefreshControl, FlatList } from "react-native";
import { useState, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useServiceAddons } from "../hooks/use-service-addons";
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
import PlantIllustration from "@/assets/illustrations/plant.svg";

export function ServiceAddonsScreen() {
  const { permissions } = useAuthPermissions();
  const { canCreate: canCreateAddon } = useServiceAddonPermissions(permissions);
  const contentWidth = useContentWidth();
  const [refreshing, setRefreshing] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingAddon, setEditingAddon] = useState<ServiceAddon | undefined>(undefined);

  const { data: addons = [], isLoading, refetch } = useServiceAddons();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const openCreate = () => {
    setEditingAddon(undefined);
    setFormOpen(true);
  };

  const openEdit = (addon: ServiceAddon) => {
    setEditingAddon(addon);
    setFormOpen(true);
  };

  const renderItem = useCallback(
    ({ item }: { item: ServiceAddon }) => (
      <RowCard>
        <ServiceAddonRow addon={item} onPress={() => openEdit(item)} />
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
          ) : addons.length === 0 ? (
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
            <FlatList
              data={addons}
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
                    {addons.length} add-on{addons.length !== 1 ? "s" : ""}
                  </Text>
                </View>
              }
            />
          )}

          <ServiceAddonFormSheet
            open={formOpen}
            onClose={() => setFormOpen(false)}
            addon={editingAddon}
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
});
