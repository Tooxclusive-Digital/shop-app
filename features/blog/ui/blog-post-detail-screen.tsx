import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCallback } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { useGetBlogPost, useDeleteBlogPost } from "../hooks/use-blog-posts";
import { SkeletonDetailCard } from "@/shared/ui/skeleton";
import { stripHtml } from "@/shared/utils/strip-html";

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
  const { data: post, isLoading, refetch } = useGetBlogPost(postId);
  const deleteMutation = useDeleteBlogPost();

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

  if (isLoading) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: Colors.background }}
        edges={["top"]}
      >
        <ScreenHeader title="" />
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <SkeletonDetailCard rows={5} />
          <SkeletonDetailCard rows={3} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!post) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: Colors.background }}
        edges={["top"]}
      >
        <ScreenHeader title="" />
        <View style={styles.centered}>
          <Ionicons name="newspaper-outline" size={48} color={Colors.border} />
          <Text style={styles.emptyTitle}>Post not found</Text>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const isPublished = post.status === "published";

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: Colors.background }}
      edges={["top"]}
    >
      <ScreenHeader
        title={post.title}
        actionIcon="ellipsis-horizontal"
        onAction={() =>
          Alert.alert(post.title, "Choose an action", [
            { text: "Edit Post", onPress: goToEdit },
            {
              text: "Delete Post",
              style: "destructive",
              onPress: handleDelete,
            },
            { text: "Cancel", style: "cancel" },
          ])
        }
      />

      <ScrollView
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
          <Image
            source={{ uri: post.coverImageUrl }}
            style={styles.coverImage}
            resizeMode="cover"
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
              <Ionicons name="star" size={12} color="#b45309" />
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
            <Text style={styles.cardTitle}>SEO</Text>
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
          <Pressable
            style={({ pressed }) => [
              styles.editBtn,
              pressed && { opacity: 0.8 },
            ]}
            onPress={goToEdit}
          >
            <Ionicons name="create-outline" size={18} color="#fff" />
            <Text style={styles.editBtnText}>Edit Post</Text>
          </Pressable>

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
              <Ionicons name="trash-outline" size={18} color={Colors.error} />
            )}
            <Text style={styles.deleteBtnText}>Delete</Text>
          </Pressable>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { padding: 12, gap: 12 },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: Colors.foreground },
  backBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  backBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  coverImage: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    backgroundColor: Colors.muted,
  },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  publishedBadge: { backgroundColor: Colors.paidBg },
  draftBadge: {
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusText: { fontSize: 12, fontWeight: "700" },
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
  featuredText: { fontSize: 12, fontWeight: "700", color: "#b45309" },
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
    fontWeight: "700",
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
    fontSize: 13,
    fontWeight: "500",
    color: Colors.foreground,
    flex: 1,
    textAlign: "right",
  },
  divider: { height: 1, backgroundColor: Colors.borderFaint },
  bodyText: { fontSize: 13, color: Colors.foreground, lineHeight: 20 },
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
