import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  FlatList,
} from "react-native";
import { useState, useMemo, useCallback } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useGetInvoices } from "../hooks/use-invoices";
import { useInvoiceCountsForTabs } from "../hooks/use-invoice-counts";
import { FilterChips } from "@/shared/ui/filter-chips";
import { InvoiceRow } from "./invoice-row";
import { Colors } from "@/shared/constants/colors";
import type { Invoice } from "../types/invoice.type";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { SkeletonInvoiceRow, SkeletonList } from "@/shared/ui/skeleton";

type Tab = "all" | "draft" | "issued" | "paid";

const TABS: { label: string; value: Tab }[] = [
  { label: "All", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Issued", value: "issued" },
  { label: "Paid", value: "paid" },
];

export function InvoicesScreen() {
  const { activeStoreId } = useStoreScope();
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const counts = useInvoiceCountsForTabs(activeStoreId);

  const params = useMemo(
    () => ({
      storeId: activeStoreId,
      status: tab === "all" ? undefined : tab,
      q: search.trim() || undefined,
      limit: 50,
      offset: 0,
    }),
    [tab, activeStoreId, search],
  );

  const { data, isLoading, refetch } = useGetInvoices(params);
  const invoices = data?.rows ?? [];

  const chips = TABS.map((t) => ({
    ...t,
    count:
      t.value === "all"
        ? counts.all
        : t.value === "draft"
          ? counts.draft
          : t.value === "issued"
            ? counts.issued
            : t.value === "paid"
              ? counts.paid
              : 0,
  }));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: Invoice }) => (
      <InvoiceRow
        invoice={item}
        onPress={() => router.push(`/(screens)/invoices/${item.id}` as any)}
      />
    ),
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <ScreenHeader
          title="Invoices"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search invoices..."
        />

        <View style={styles.tabsWrapper}>
          <FilterChips chips={chips} value={tab} onChange={setTab} />
        </View>

        <FlatList
          data={isLoading ? [] : invoices}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
          contentContainerStyle={
            invoices.length === 0 && !isLoading
              ? styles.emptyContainer
              : styles.listContent
          }
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            isLoading ? (
              <SkeletonList count={8} RowComponent={SkeletonInvoiceRow} />
            ) : (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="document-text-outline"
                  size={48}
                  color={Colors.border}
                />
                <Text style={styles.emptyTitle}>No invoices found</Text>
                <Text style={styles.emptySubtitle}>
                  {search
                    ? "Try a different search"
                    : "Invoices will appear here"}
                </Text>
              </View>
            )
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.card },
  container: { flex: 1, backgroundColor: Colors.card },
  tabsWrapper: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
    backgroundColor: Colors.card,
  },
  listContent: {
    paddingBottom: 40,
  },
  emptyContainer: {
    flex: 1,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginLeft: 16,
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
  emptyTitle: { fontSize: 16, fontWeight: "700", color: Colors.foreground },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.placeholder,
    textAlign: "center",
  },
});
