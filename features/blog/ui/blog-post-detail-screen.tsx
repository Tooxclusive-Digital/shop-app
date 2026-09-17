import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCallback, useState } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useBlogPermissions } from "../hooks/use-blog-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { TopCropImage } from "@/shared/ui/top-crop-image";
import { useGetBlogPost, useDeleteBlogPost } from "../hooks/use-blog-posts";
import { SkeletonDetailCard } from "@/shared/ui/skeleton";
import { stripHtml } from "@/shared/utils/strip-html";
import { BlogPostActionsMenuSheet } from "./blog-post-actions-menu-sheet";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

function fmtDate(raw: string | null | undefined) {
  if (!raw) return "—";
  return new Date(raw).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function BlogPostDetailScreen({ postId }: { postId: string }) {
  const { permissions } = useAuthPermissions();
  const { canUpdate: canUpdatePost, canDelete: canDeletePost } =
    useBlogPermissions(permissions);
  const contentWidth = useContentWidth();
  const { data: post, isLoading, refetch } = useGetBlogPost(postId);
  const deleteMutation = useDeleteBlogPost();
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleDelete = () => {
    Alert.alert(
      "Delete post",
      `Delete "${post?.title}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteMutation.mutateAsync(postId);
            router.back();
          },
        },
      ],
    );
  };

  const goToEdit = () => {
    router.push(`/(screens)/blog/${postId}/edit` as any);
  };

  const isPublished = post?.status === "published";

  const moreMenuItems: {
    label: string;
    icon: keyof typeof Feather.glyphMap;
    destructive?: boolean;
    onPress: () => void;
  }[] = [];
  if (canUpdatePost) {
    moreMenuItems.push({ label: "Edit Post", icon: "edit-2", onPress: goToEdit });
  }
  if (canDeletePost) {
    moreMenuItems.push({
      label: "Delete Post",
      icon: "trash-2",
      destructive: true,
      onPress: handleDelete,
    });
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <WashHeader
        title={post?.title ?? ""}
        right={
          post ? (
            <Pressable
              style={styles.roundBackBtn}
              onPress={() => setMoreMenuOpen(true)}
            >
              <Feather
                name="more-horizontal"
                size={20}
                color={Colors.foreground}
              />
            </Pressable>
          ) : undefined
        }
      />


      {isLoading ? (
        <KeyboardAwareScrollView contentContainerStyle={styles.scrollContent}>
          <SkeletonDetailCard rows={5} />
          <SkeletonDetailCard rows={3} />
        </KeyboardAwareScrollView>
      ) : !post ? (
        <View style={styles.centered}>
          <Feather name="book-open" size={48} color={Colors.border} />
          <Text style={styles.emptyTitle}>Post not found</Text>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>Go back</Text>
          </Pressable>
        </View>
      ) : (
      <KeyboardAwareScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Cover image */}
        {post.coverImageUrl ? (
          <TopCropImage
            source={{ uri: post.coverImageUrl }}
            height={200}
            borderRadius={12}
          />
        ) : null}

        {/* Status + featured */}
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusBadge,
              isPublished ? styles.publishedBadge : styles.draftBadge,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                isPublished ? styles.publishedText : styles.draftText,
              ]}
            >
              {isPublished ? "Published" : "Draft"}
            </Text>
          </View>
          {post.isFeatured && (
            <View style={styles.featuredBadge}>
              <Feather name="star" size={12} color="#b45309" />
              <Text style={styles.featuredText}>Featured</Text>
            </View>
          )}
        </View>

        {/* Details */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Details</Text>
          <InfoRow label="Slug" value={`/${post.slug}`} />
          <View style={styles.divider} />
          <InfoRow label="Created" value={fmtDate(post.createdAt)} />
          <View style={styles.divider} />
          <InfoRow label="Updated" value={fmtDate(post.updatedAt)} />
          <View style={styles.divider} />
          <InfoRow label="Published" value={fmtDate(post.publishedAt)} />
        </View>

        {/* Excerpt */}
        {post.excerpt ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Excerpt</Text>
            <Text style={styles.bodyText}>{post.excerpt}</Text>
          </View>
        ) : null}

        {/* Content preview */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Content preview</Text>
          <Text style={styles.bodyText} numberOfLines={12}>
            {stripHtml(post.content)}
          </Text>
          {post.content.length > 400 && (
            <Pressable onPress={goToEdit}>
              <Text style={styles.truncatedNote}>
                Preview truncated — tap Edit to see full content
              </Text>
            </Pressable>
          )}
        </View>

        {/* SEO */}
        {post.seoTitle || post.seoDescription ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Search & sharing (SEO)</Text>
            {post.seoTitle ? (
              <>
                <InfoRow label="SEO Title" value={post.seoTitle} />
                <View style={styles.divider} />
              </>
            ) : null}
            {post.seoDescription ? (
              <InfoRow label="SEO Description" value={post.seoDescription} />
            ) : null}
          </View>
        ) : null}

        {/* Actions */}
        <View style={styles.actions}>
          {canUpdatePost && (
            <Pressable
              style={({ pressed }) => [
                styles.editBtn,
                pressed && { opacity: 0.8 },
              ]}
              onPress={goToEdit}
            >
              <Feather name="edit-2" size={18} color="#fff" />
              <Text style={styles.editBtnText}>Edit Post</Text>
            </Pressable>
          )}

          {canDeletePost && (
          <Pressable
            style={({ pressed }) => [
              styles.deleteBtn,
              pressed && { opacity: 0.8 },
            ]}
            onPress={handleDelete}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? (
              <ActivityIndicator size="small" color={Colors.error} />
            ) : (
              <Feather name="trash-2" size={18} color={Colors.error} />
            )}
            <Text style={styles.deleteBtnText}>Delete</Text>
          </Pressable>
          )}
        </View>

        <View style={{ height: 40 }} />
      </KeyboardAwareScrollView>
      )}

      {post && (
        <BlogPostActionsMenuSheet
          open={moreMenuOpen}
          onClose={() => setMoreMenuOpen(false)}
          title={post.title}
          items={moreMenuItems}
        />
      )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  roundBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 12, gap: 12 },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  backBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  backBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  publishedBadge: { backgroundColor: Colors.paidBg },
  draftBadge: {
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusText: { fontSize: 12, fontWeight: "600" },
  publishedText: { color: Colors.paidText },
  draftText: { color: Colors.placeholder },
  featuredBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "#fef3c7",
  },
  featuredText: { fontSize: 12, fontWeight: "600", color: "#b45309" },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 8,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 2,
  },
  infoLabel: { fontSize: 13, color: Colors.placeholder, flexShrink: 0 },
  infoValue: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.foreground,
    flex: 1,
    textAlign: "right",
  },
  divider: { height: 1, backgroundColor: Colors.borderFaint },
  bodyText: { fontSize: 14, color: Colors.foreground, lineHeight: 20 },
  truncatedNote: {
    fontSize: 11,
    color: Colors.primary,
    fontStyle: "italic",
    marginTop: 4,
  },
  actions: { flexDirection: "row", gap: 10, marginTop: 4 },
  editBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 13,
  },
  editBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  deleteBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.errorLight ?? "#fff1f1",
    borderRadius: 10,
    paddingVertical: 13,
    borderWidth: 1.5,
    borderColor: Colors.error,
  },
  deleteBtnText: { fontSize: 14, fontWeight: "600", color: Colors.error },
});
