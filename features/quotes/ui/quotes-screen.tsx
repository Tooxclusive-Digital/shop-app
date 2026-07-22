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
import { useGetQuotes } from "../hooks/use-quotes";
import { useQuoteCountsForTabs } from "../hooks/use-quote-counts";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { QuoteRow } from "./quote-row";
import { CreateQuoteSheet } from "./create-quote-sheet";
import { Colors } from "@/shared/constants/colors";
import type { Quote, QuoteStatus } from "../types/quote.type";
import { HeaderWash } from "@/shared/ui/header-wash";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { useQuotePermissions } from "../hooks/use-quote-permissions";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { SkeletonInvoiceRow, SkeletonList } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import SittingReadingIllustration from "@/assets/illustrations/sitting-reading.svg";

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

function QuotesScreenInner() {
  const { permissions } = useAuthPermissions();
  const { canCreate: canCreateQuote } = useQuotePermissions(permissions);
  const contentWidth = useContentWidth();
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
      limit: 500,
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
      <RowCard>
        <QuoteRow
          quote={item}
          onPress={() => router.push(`/(screens)/quotes/${item.id}` as any)}
        />
      </RowCard>
    ),
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="Quotes"
          right={
            canCreateQuote ? (
              <Pressable
                style={styles.headerAddBtn}
                onPress={() => setCreateOpen(true)}
              >
                <Feather name="plus" size={20} color="#fff" />
              </Pressable>
            ) : undefined
          }
        />

        <View style={styles.tabsWrapper}>
          <SegmentedTabs tabs={chips} value={tab} onChange={setTab} scrollable />
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color={Colors.placeholder} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name or email..."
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
          data={isLoading ? [] : quotes}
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
            quotes.length === 0 && !isLoading
              ? styles.emptyContainer
              : styles.listContent
          }
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            isLoading ? (
              <SkeletonList count={8} RowComponent={SkeletonInvoiceRow} />
            ) : (
              <EmptyState
                illustration={SittingReadingIllustration}
                title="No quotes found"
                description={
                  search
                    ? "Try a different search"
                    : "Quote requests will appear here"
                }
                primaryAction={
                  canCreateQuote
                    ? {
                        label: "Create Quote",
                        onPress: () => setCreateOpen(true),
                      }
                    : undefined
                }
              />
            )
          }
        />

        <CreateQuoteSheet
          open={createOpen}
          onClose={() => setCreateOpen(false)}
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
  headerAddBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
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

export function QuotesScreen() {
  return (
    <PermissionScreenGate anyOf={["quotes.read"]} name="Quotes">
      <QuotesScreenInner />
    </PermissionScreenGate>
  );
}
