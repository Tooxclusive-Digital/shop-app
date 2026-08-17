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
import { router } from "expo-router";
import { useServices, useDeleteService } from "../hooks/use-services";
import { ServiceRow } from "./service-row";
import { ServiceFormSheet } from "./service-form-sheet";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useServicePermissions } from "../hooks/use-service-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { Colors } from "@/shared/constants/colors";
import type { Service } from "../types/service.type";
import { SkeletonCollectionRow, SkeletonList } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import PlantIllustration from "@/assets/illustrations/plant.svg";

// Row wrapper owns the delete mutation for its specific service id — keeps
// hook usage at a stable per-row call site.
function ServiceListRow({
  service,
  canUpdate,
  canDelete,
  onEdit,
}: {
  service: Service;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (service: Service) => void;
}) {
  const deleteService = useDeleteService(service.id);

  const handleDelete = () => {
    Alert.alert(
      "Delete Service",
      `"${service.name}" will be deleted permanently.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteService.mutateAsync();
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
      <ServiceRow
        service={service}
        onPress={() => (canUpdate ? onEdit(service) : undefined)}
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

export function ServicesScreen() {
  const { permissions } = useAuthPermissions();
  const { canCreate, canUpdate, canDelete } = useServicePermissions(permissions);
  const contentWidth = useContentWidth();
  const [refreshing, setRefreshing] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | undefined>(
    undefined,
  );

  const { data: services = [], isLoading, refetch } = useServices();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const openCreate = () => {
    setEditingService(undefined);
    setSheetOpen(true);
  };

  const openEdit = useCallback((service: Service) => {
    setEditingService(service);
    setSheetOpen(true);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: Service }) => (
      <ServiceListRow
        service={item}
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
            title="Services"
            right={
              canCreate ? (
                <Pressable style={styles.addBtn} onPress={openCreate}>
                  <Feather name="plus" size={20} color="#fff" />
                </Pressable>
              ) : undefined
            }
          />

          <Pressable
            style={styles.categoriesLink}
            onPress={() => router.push("/(screens)/bookings/categories" as any)}
          >
            <Feather name="folder" size={14} color={Colors.primary} />
            <Text style={styles.categoriesLinkText}>Manage Categories</Text>
            <Feather name="chevron-right" size={14} color={Colors.primary} />
          </Pressable>

          {isLoading ? (
            <SkeletonList count={6} RowComponent={SkeletonCollectionRow} />
          ) : services.length === 0 ? (
            <EmptyState
              illustration={PlantIllustration}
              title="No services yet"
              description="Create services that customers can book"
              primaryAction={
                canCreate
                  ? { label: "Create Service", onPress: openCreate }
                  : undefined
              }
            />
          ) : (
            <FlatList
              data={services}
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
                    {services.length} service
                    {services.length !== 1 ? "s" : ""}
                  </Text>
                </View>
              }
            />
          )}

          <ServiceFormSheet
            open={sheetOpen}
            onClose={() => setSheetOpen(false)}
            service={editingService}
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
  categoriesLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    marginLeft: 16,
    marginBottom: 4,
    paddingVertical: 4,
  },
  categoriesLinkText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.primary,
  },
  listContent: { paddingTop: 10, paddingBottom: 40 },
  countRow: { paddingHorizontal: 16, paddingBottom: 6 },
  countText: { fontSize: 12, fontWeight: "600", color: Colors.placeholder },
  deleteBtn: { padding: 2 },
});
