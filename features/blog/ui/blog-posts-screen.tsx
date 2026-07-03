import {
  View,
  Text,
  StyleSheet,
  Pressable,
  RefreshControl,
  SectionList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useMemo, useCallback } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { FilterChips } from "@/shared/ui/filter-chips";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useGetBlogPosts } from "../hooks/use-blog-posts";
import { BlogPostRow } from "./blog-post-row";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import type { BlogPostListRow } from "../types/blog-post.type";
import { ScreenHeader } from "@/shared/ui/screen-header";

type StatusFilter = "all" | "published" | "draft";

type Section = { title: string; data: BlogPostListRow[] };

const TABS: { label: string; value: StatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "Published", value: "published" },
  { label: "Draft", value: "draft" },
];

function getSectionTitle(dateStr: string | Date): string {
  const date = new Date(dateStr);
  const now = new Date();

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  const startOfThisWeek = new Date(startOfToday);
  startOfThisWeek.setDate(startOfThisWeek.getDate() - startOfThisWeek.getDay());

  const startOfLastWeek = new Date(startOfThisWeek);
  startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);

  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  if (date >= startOfToday) return "Today";
  if (date >= startOfYesterday) return "Yesterday";
  if (date >= startOfThisWeek) return "This Week";
  if (date >= startOfLastWeek) return "Last Week";
  if (date >= startOfThisMonth) return "This Month";

  return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

function groupIntoSections(posts: BlogPostListRow[]): Section[] {
  const map = new Map<string, BlogPostListRow[]>();

  for (const post of posts) {
    if (!post.createdAt) continue;
    const title = getSectionTitle(post.createdAt);
    if (!map.has(title)) map.set(title, []);
    map.get(title)!.push(post);
  }

  const sections: Section[] = [];
  map.forEach((data, title) => sections.push({ title, data }));
  return sections;
}

export function BlogPostsScreen() {
  const { activeStoreId } = useStoreScope();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const debouncedSearch = useDebounceValue(search, 400);

  const params = useMemo(
    () => ({
      storeId: activeStoreId ?? undefined,
      search: debouncedSearch.trim() || undefined,
      status: statusFilter === "all" ? undefined : statusFilter,
      limit: 50,
      offset: 0,
    }),
    [activeStoreId, debouncedSearch, statusFilter],
  );

  const { data, isLoading, refetch } = useGetBlogPosts(params);
  const posts = data?.rows ?? [];

  const sections = useMemo(() => groupIntoSections(posts), [posts]);

  const chips = TABS.map((t) => ({ ...t, count: undefined }));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = useCallback(
    ({ item }: { item: BlogPostListRow }) => (
      <BlogPostRow
        post={item}
        onPress={() => router.push(`/(screens)/blog/${item.id}` as any)}
      />
    ),
    [],
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: Section }) => (
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{section.title}</Text>
        <Text style={styles.sectionCount}>
          {section.data.length} post{section.data.length !== 1 ? "s" : ""}
        </Text>
      </View>
    ),
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <ScreenHeader
          title="Blog Posts"
          actionIcon="add-circle-outline"
          onAction={() => router.push("/(screens)/blog/create" as any)}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search posts…"
        />
        <View style={styles.tabsWrapper}>
          <FilterChips
            chips={chips}
            value={statusFilter}
            onChange={setStatusFilter}
          />
        </View>

        {isLoading ? (
          <SkeletonList
            count={6}
            RowComponent={() => <SkeletonListRow lines={3} />}
          />
        ) : posts.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name="newspaper-outline"
              size={48}
              color={Colors.border}
            />
            <Text style={styles.emptyTitle}>No posts found</Text>
            <Text style={styles.emptySubtitle}>
              {search
                ? "Try a different search term"
                : "Create your first blog post"}
            </Text>
            {!search && (
              <Pressable
                style={styles.createEmptyBtn}
                onPress={() => setCreateOpen(true)}
              >
                <Text style={styles.createEmptyBtnText}>Create Post</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            renderSectionHeader={renderSectionHeader}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={Colors.primary}
              />
            }
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            stickySectionHeadersEnabled
          />
        )}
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
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  sectionCount: {
    fontSize: 11,
    color: Colors.subtle,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.borderFaint,
  },
  emptyBox: {
    flex: 1,
    paddingTop: 80,
    alignItems: "center",
    justifyContent: "center",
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
  createEmptyBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
});
