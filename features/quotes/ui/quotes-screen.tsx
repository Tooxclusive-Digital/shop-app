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
import { useGetQuotes } from "../hooks/use-quotes";
import { useQuoteCountsForTabs } from "../hooks/use-quote-counts";
import { FilterChips } from "@/shared/ui/filter-chips";
import { QuoteRow } from "./quote-row";
import { CreateQuoteSheet } from "./create-quote-sheet";
import { Colors } from "@/shared/constants/colors";
import type { Quote, QuoteStatus } from "../types/quote.type";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { SkeletonInvoiceRow, SkeletonList } from "@/shared/ui/skeleton";

type Tab = "new" | "in_progress" | "converted" | "archived" | "all";

const TABS: { label: string; value: Tab }[] = [
  { label: "New", value: "new" },
  { label: "In Progress", value: "in_progress" },
  { label: "Converted", value: "converted" },
  { label: "Archived", value: "archived" },
  { label: "All", value: "all" },
];

const TAB_TO_STATUS: Record<Tab, QuoteStatus | undefined> = {
  all: undefined,
  new: "new",
  in_progress: "in_progress",
  converted: "converted",
  archived: "archived",
};

export function QuotesScreen() {
  const { activeStoreId } = useStoreScope();
  const [tab, setTab] = useState<Tab>("new");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const counts = useQuoteCountsForTabs(activeStoreId);

  const params = useMemo(
    () => ({
      storeId: activeStoreId ?? "",
      status: TAB_TO_STATUS[tab],
      search: search.trim() || undefined,
      limit: 50,
      offset: 0,
      includeArchived: tab === "archived" || tab === "all",
    }),
    [tab, activeStoreId, search],
  );

  const { data, isLoading, refetch } = useGetQuotes(params);
  const quotes = data?.rows ?? [];

  const chips = TABS.map((t) => ({
    ...t,
    count:
      t.value === "all"
        ? counts.all
        : t.value === "new"
          ? counts.new
          : t.value === "in_progress"
            ? counts.inProgress
            : t.value === "converted"
              ? counts.converted
              : t.value === "archived"
                ? counts.archived
                : 0,
  }));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: Quote }) => (
      <QuoteRow
        quote={item}
        onPress={() => router.push(`/(screens)/quotes/${item.id}` as any)}
      />
    ),
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <ScreenHeader
          title="Quotes"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by name or email..."
          onAction={() => setCreateOpen(true)}
        />

        <View style={styles.tabsWrapper}>
          <FilterChips chips={chips} value={tab} onChange={setTab} />
        </View>

        <FlatList
          data={isLoading ? [] : quotes}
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
            quotes.length === 0 && !isLoading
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
                  name="chatbubble-ellipses-outline"
                  size={48}
                  color={Colors.border}
                />
                <Text style={styles.emptyTitle}>No quotes found</Text>
                <Text style={styles.emptySubtitle}>
                  {search
                    ? "Try a different search"
                    : "Quote requests will appear here"}
                </Text>
                <Pressable
                  style={styles.createEmptyBtn}
                  onPress={() => setCreateOpen(true)}
                >
                  <Text style={styles.createEmptyBtnText}>Create Quote</Text>
                </Pressable>
              </View>
            )
          }
        />

        <CreateQuoteSheet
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
  createEmptyBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  createEmptyBtnText: { fontSize: 14, fontWeight: "600", color: Colors.card },
});
