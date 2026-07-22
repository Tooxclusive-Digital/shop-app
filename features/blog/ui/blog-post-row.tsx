import { View, Text, Pressable, StyleSheet, Image } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { BlogPostListRow } from "../types/blog-post.type";

function fmtDate(raw: string | Date | null) {
  if (!raw) return "—";
  return new Date(raw).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

type Props = {
  post: BlogPostListRow;
  onPress: () => void;
  showDivider?: boolean;
};

export function BlogPostRow({ post, onPress, showDivider }: Props) {
  const isPublished = post.status === "published";

  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        showDivider && styles.rowDivider,
        pressed && styles.rowPressed,
      ]}
      onPress={onPress}
    >
      {/* Thumb */}
      <View style={styles.thumb}>
        {post.coverImageUrl ? (
          <Image source={{ uri: post.coverImageUrl }} style={styles.thumbImg} />
        ) : (
          <Feather
            name="book-open"
            size={22}
            color={Colors.placeholder}
          />
        )}
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {post.title}
        </Text>
        <Text style={styles.slug} numberOfLines={1}>
          /{post.slug}
        </Text>
        <View style={styles.meta}>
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
              <Feather name="star" size={10} color="#b45309" />
              <Text style={styles.featuredText}>Featured</Text>
            </View>
          )}
          <Text style={styles.date}>{fmtDate(post.createdAt)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  rowPressed: { backgroundColor: Colors.muted },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    flexShrink: 0,
  },
  thumbImg: { width: "100%", height: "100%" },
  content: { flex: 1, gap: 3 },
  title: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    lineHeight: 19,
  },
  slug: {
    fontSize: 11,
    color: Colors.placeholder,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
    flexWrap: "wrap",
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  publishedBadge: { backgroundColor: Colors.paidBg },
  draftBadge: {
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusText: { fontSize: 10, fontWeight: "700" },
  publishedText: { color: Colors.paidText },
  draftText: { color: Colors.placeholder },
  featuredBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: "#fef3c7",
  },
  featuredText: { fontSize: 10, fontWeight: "700", color: "#b45309" },
  date: { fontSize: 11, color: Colors.subtle },
});
