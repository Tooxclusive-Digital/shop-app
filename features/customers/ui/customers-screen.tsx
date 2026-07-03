import {
  View,
  Text,
  StyleSheet,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  FlatList,
} from "react-native";
import { useState, useMemo, useCallback } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useGetCustomers } from "../hooks/use-customers";
import { CustomerRow } from "./customer-row";
import { CreateCustomerSheet } from "./create-customer-sheet";
import { Colors } from "@/shared/constants/colors";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { TabScreenHeader } from "@/shared/ui/tab-screen-header";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";

export function CustomersScreen() {
  const tabBarHeight = useTabBarHeight();
  const { activeStoreId } = useStoreScope();
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const debouncedSearch = useDebounceValue(search, 400);

  const params = useMemo(
    () => ({
      storeId: activeStoreId,
      search: debouncedSearch.trim() || undefined,
      limit: 50,
      offset: 0,
    }),
    [activeStoreId, debouncedSearch],
  );

  const { data, isLoading, refetch } = useGetCustomers(params);
  const customers = data?.rows ?? [];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <TabScreenHeader
          title="Customers"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by name, email, phone..."
          onAction={() => setCreateOpen(true)}
        />

        <FlatList
          data={isLoading ? [] : customers}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <CustomerRow
              customer={item}
              onPress={() =>
                router.push(`/(screens)/customers/${item.id}` as any)
              }
            />
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
          contentContainerStyle={
            customers.length === 0 && !isLoading
              ? styles.emptyContainer
              : [styles.listContent, { paddingBottom: tabBarHeight }]
          }
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            isLoading ? (
              <SkeletonList
                count={8}
                RowComponent={() => <SkeletonListRow hasAvatar lines={3} />}
              />
            ) : (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="people-outline"
                  size={48}
                  color={Colors.border}
                />
                <Text style={styles.emptyTitle}>No customers found</Text>
                <Text style={styles.emptySubtitle}>
                  {search
                    ? "Try a different search"
                    : "Customers will appear here"}
                </Text>
                {!search && (
                  <Pressable
                    style={styles.createEmptyBtn}
                    onPress={() => setCreateOpen(true)}
                  >
                    <Text style={styles.createEmptyBtnText}>Add Customer</Text>
                  </Pressable>
                )}
              </View>
            )
          }
        />

        <CreateCustomerSheet
          open={createOpen}
          onClose={() => setCreateOpen(false)}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.card },
  container: { flex: 1, backgroundColor: Colors.card },
  listContent: {
    paddingBottom: 40,
  },
  emptyContainer: {
    flex: 1,
  },
  countRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  countText: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.placeholder,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginLeft: 68,
  },
  loadingBox: {
    paddingTop: 80,
    alignItems: "center",
  },
  emptyBox: {
    paddingTop: 80,
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.foreground,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.placeholder,
    textAlign: "center",
  },
  createEmptyBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  createEmptyBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },
});
