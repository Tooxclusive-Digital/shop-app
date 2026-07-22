import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  FlatList,
  TextInput,
  Pressable,
} from "react-native";
import { useState, useMemo, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useGetReviews, useReviewCounts } from "../hooks/use-reviews";
import { ReviewRow } from "./review-row";
import { ModerateReviewSheet } from "./moderate-review-sheet";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useReviewPermissions } from "../hooks/use-review-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { RowCard } from "@/shared/ui/row-card";
import { Colors } from "@/shared/constants/colors";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import type { Review } from "../types/review.type";
import { SkeletonList, SkeletonReviewRow } from "@/shared/ui/skeleton";
import { EmptyState } from "@/shared/ui/empty-state";
import ChillingIllustration from "@/assets/illustrations/chilling.svg";

type Tab = "pending" | "approved" | "all";

const TABS: { label: string; value: Tab }[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
];

export function ReviewsScreen() {
  const { permissions } = useAuthPermissions();
  const { canModerate } = useReviewPermissions(permissions);
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);

  const debouncedSearch = useDebounceValue(search, 400);

  const isApproved =
    tab === "approved" ? true : tab === "pending" ? false : undefined;

  const params = useMemo(
    () => ({
      isApproved,
      search: debouncedSearch.trim() || undefined,
      storeId: activeStoreId ?? undefined,
      limit: 500,
      offset: 0,
    }),
    [tab, debouncedSearch, activeStoreId],
  );

  const { data, isLoading, refetch } = useGetReviews(params);
  const counts = useReviewCounts({
    search: debouncedSearch.trim() || undefined,
    storeId: activeStoreId ?? undefined,
  });

  const reviews = data?.items ?? [];

  const chips = TABS.map((t) => ({
    ...t,
    count:
      t.value === "pending"
        ? counts.pending
        : t.value === "approved"
          ? counts.approved
          : counts.all,
  }));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: Review }) => (
      <RowCard>
        <ReviewRow
          review={item}
          onPress={canModerate ? () => setSelectedReview(item) : undefined}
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
        <WashHeader title="Reviews" />

        <View style={styles.tabsWrapper}>
          <SegmentedTabs tabs={chips} value={tab} onChange={setTab} />
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color={Colors.placeholder} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name, email..."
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
          data={isLoading ? [] : reviews}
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
            reviews.length === 0 && !isLoading
              ? styles.emptyContainer
              : styles.listContent
          }
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            isLoading ? (
              <SkeletonList count={6} RowComponent={SkeletonReviewRow} />
            ) : (
              <EmptyState
                illustration={ChillingIllustration}
                title="No reviews found"
                description={
                  tab === "pending"
                    ? "No reviews pending moderation"
                    : "Reviews will appear here"
                }
              />
            )
          }
        />

        <ModerateReviewSheet
          open={!!selectedReview}
          onClose={() => setSelectedReview(null)}
          review={selectedReview}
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
  searchRow: { paddingHorizontal: 16, paddingBottom: 10 },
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
  tabsWrapper: { paddingTop: 10, paddingBottom: 10, paddingHorizontal: 16 },
  listContent: { paddingTop: 4, paddingBottom: 40 },
  emptyContainer: { flex: 1 },
  loadingBox: { paddingTop: 80, alignItems: "center" },
});
