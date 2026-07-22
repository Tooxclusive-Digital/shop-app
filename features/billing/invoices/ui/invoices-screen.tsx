import {
  View,
  Text,
  Pressable,
  TextInput,
  StyleSheet,
  RefreshControl,
  FlatList,
} from "react-native";
import { useState, useMemo, useCallback } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useGetInvoices } from "../hooks/use-invoices";
import { useInvoiceCountsForTabs } from "../hooks/use-invoice-counts";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { InvoiceRow } from "./invoice-row";
import { Colors } from "@/shared/constants/colors";
import type { Invoice } from "../types/invoice.type";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { SkeletonInvoiceRow, SkeletonList } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import SleekIllustration from "@/assets/illustrations/sleek.svg";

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
      limit: 500,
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
      <RowCard>
        <InvoiceRow
          invoice={item}
          onPress={() => router.push(`/(screens)/invoices/${item.id}` as any)}
        />
      </RowCard>
    ),
    [],
  );

  const contentWidth = useContentWidth();


  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="Invoices" />

        <View style={styles.tabsWrapper}>
          <SegmentedTabs tabs={chips} value={tab} onChange={setTab} />
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color={Colors.placeholder} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search invoices..."
              placeholderTextColor={Colors.placeholder}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} hitSlop={8}>
                <Feather name="x-circle" size={16} color={Colors.placeholder} />
              </Pressable>
            )}
          </View>
        </View>

        <FlatList
          data={isLoading ? [] : invoices}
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
            invoices.length === 0 && !isLoading
              ? styles.emptyContainer
              : styles.listContent
          }
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            isLoading ? (
              <SkeletonList count={8} RowComponent={SkeletonInvoiceRow} />
            ) : (
              <EmptyState
                illustration={SleekIllustration}
                title="No invoices found"
                description={
                  search
                    ? "Try a different search"
                    : "Invoices will appear here"
                }
              />
            )
          }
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
  tabsWrapper: { paddingTop: 10, paddingBottom: 10, paddingHorizontal: 16 },
  searchRow: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.foreground },
  listContent: {
    paddingTop: 4,
    paddingBottom: 40,
  },
  emptyContainer: {
    flex: 1,
  },
  loadingBox: {
    paddingTop: 80,
    alignItems: "center",
  },
});
