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
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useServicePermissions } from "../hooks/use-service-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { ListScreenHeader } from "@/shared/ui/list-screen-header";
import { Colors } from "@/shared/constants/colors";
import type { Service } from "../types/service.type";
import { SkeletonCollectionRow, SkeletonList } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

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
    <View style={styles.item}>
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
    </View>
  );
}

export function ServicesScreen() {
  const { permissions } = useAuthPermissions();
  const { canCreate, canUpdate, canDelete } =
    useServicePermissions(permissions);
  const contentWidth = useContentWidth();
  const [refreshing, setRefreshing] = useState(false);

  const { data: services = [], isLoading, refetch } = useServices();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const openCreate = () =>
    router.push("/(screens)/bookings/services/new" as never);

  const openEdit = useCallback((service: Service) => {
    router.push(`/(screens)/bookings/services/${service.id}` as never);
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
      <View style={styles.container}>
        <View style={[styles.contentColumn, contentWidth]}>
          <ListScreenHeader
            title="Services"
            onAdd={canCreate ? openCreate : undefined}
            addLabel="New service"
            actions={
              <Pressable
                style={({ pressed }) => [
                  styles.headerLink,
                  pressed && styles.pressed,
                ]}
                onPress={() =>
                  router.push("/(screens)/bookings/categories" as any)
                }
                accessibilityRole="button"
                accessibilityLabel="Service categories"
              >
                <Text style={styles.headerLinkText}>Categories</Text>
              </Pressable>
            }
          />

          {isLoading ? (
            <SkeletonList count={6} RowComponent={SkeletonCollectionRow} />
          ) : services.length === 0 ? (
            <EmptyState
              icon="scissors"
              title="No services yet"
              description="Create services that customers can book"
              primaryAction={
                canCreate
                  ? { label: "New service", onPress: openCreate }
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
  listContent: { paddingTop: 4, paddingBottom: 40 },
  item: {
    marginHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerLink: { height: 36, justifyContent: "center", paddingHorizontal: 4 },
  headerLinkText: { fontSize: 15, fontWeight: "600", color: Colors.primary },
  pressed: { opacity: 0.6 },
  deleteBtn: { padding: 2 },
});
