import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  FlatList,
} from "react-native";
import { useState, useMemo, useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useGetReviews, useReviewCounts } from "../hooks/use-reviews";
import { FilterChips } from "@/shared/ui/filter-chips";
import { ReviewRow } from "./review-row";
import { ModerateReviewSheet } from "./moderate-review-sheet";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { Colors } from "@/shared/constants/colors";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import type { Review } from "../types/review.type";
import { SkeletonList, SkeletonReviewRow } from "@/shared/ui/skeleton";

type Tab = "pending" | "approved" | "all";

const TABS: { label: string; value: Tab }[] = [
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "All", value: "all" },
];

export function ReviewsScreen() {
  const { activeStoreId } = useStoreScope();
  const [tab, setTab] = useState<Tab>("pending");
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
      limit: 50,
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
      <ReviewRow review={item} onPress={() => setSelectedReview(item)} />
    ),
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <ScreenHeader
          title="Reviews"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by name, email..."
        />

        <View style={styles.tabsWrapper}>
          <FilterChips chips={chips} value={tab} onChange={setTab} />
        </View>

        <FlatList
          data={isLoading ? [] : reviews}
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
            reviews.length === 0 && !isLoading
              ? styles.emptyContainer
              : styles.listContent
          }
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            isLoading ? (
              <SkeletonList count={6} RowComponent={SkeletonReviewRow} />
            ) : (
              <View style={styles.emptyBox}>
                <Ionicons name="star-outline" size={48} color={Colors.border} />
                <Text style={styles.emptyTitle}>No reviews found</Text>
                <Text style={styles.emptySubtitle}>
                  {tab === "pending"
                    ? "No reviews pending moderation"
                    : "Reviews will appear here"}
                </Text>
              </View>
            )
          }
        />

        <ModerateReviewSheet
          open={!!selectedReview}
          onClose={() => setSelectedReview(null)}
          review={selectedReview}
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
  listContent: { paddingBottom: 40 },
  emptyContainer: { flex: 1 },
  separator: { height: 1, backgroundColor: Colors.borderFaint, marginLeft: 16 },
  loadingBox: { paddingTop: 80, alignItems: "center" },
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
