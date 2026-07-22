import {
  View,
  Text,
  Pressable,
  TextInput,
  StyleSheet,
  RefreshControl,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useMemo, useCallback } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SegmentedTabs } from "@/shared/ui/segmented-tabs";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useGetBlogPosts } from "../hooks/use-blog-posts";
import { BlogPostRow } from "./blog-post-row";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";
import type { BlogPostListRow } from "../types/blog-post.type";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useBlogPermissions } from "../hooks/use-blog-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { RowCard } from "@/shared/ui/row-card";
import { EmptyState } from "@/shared/ui/empty-state";
import ReadingIllustration from "@/assets/illustrations/reading.svg";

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
  const { permissions } = useAuthPermissions();
  const { canCreate: canCreatePost } = useBlogPermissions(permissions);
  const contentWidth = useContentWidth();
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
      limit: 500,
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

  const renderSection = useCallback(
    ({ item: section }: { item: Section }) => (
      <View style={styles.listCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <Text style={styles.sectionCount}>
            {section.data.length} post{section.data.length !== 1 ? "s" : ""}
          </Text>
        </View>
        {section.data.map((post, index) => (
          <BlogPostRow
            key={post.id}
            post={post}
            onPress={() => router.push(`/(screens)/blog/${post.id}` as any)}
            showDivider={index > 0}
          />
        ))}
      </View>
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
          title="Blog Posts"
          right={
            canCreatePost ? (
              <Pressable
                style={styles.headerAddBtn}
                onPress={() => router.push("/(screens)/blog/create" as any)}
              >
                <Feather name="plus" size={20} color="#fff" />
              </Pressable>
            ) : undefined
          }
        />

        <View style={styles.tabsWrapper}>
          <SegmentedTabs
            tabs={chips}
            value={statusFilter}
            onChange={setStatusFilter}
          />
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color={Colors.placeholder} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search posts…"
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

        {isLoading ? (
          <SkeletonList
            count={6}
            RowComponent={() => <SkeletonListRow lines={3} />}
          />
        ) : posts.length === 0 ? (
          <EmptyState
            illustration={ReadingIllustration}
            title="No posts found"
            description={
              search
                ? "Try a different search term"
                : "Create your first blog post"
            }
            primaryAction={
              !search && canCreatePost
                ? { label: "Create Post", onPress: () => setCreateOpen(true) }
                : undefined
            }
          />
        ) : (
          <FlatList
            data={sections}
            keyExtractor={(section) => section.title}
            renderItem={renderSection}
            ItemSeparatorComponent={() => <View style={styles.sectionGap} />}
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
  listContent: { paddingTop: 4, paddingBottom: 40 },
  sectionGap: { height: 14 },
  listCard: {
    marginHorizontal: 16,
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    overflow: "hidden",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: Colors.card,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
  },
  sectionCount: {
    fontSize: 11,
    color: Colors.subtle,
  },
});
