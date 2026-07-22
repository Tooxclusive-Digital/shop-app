import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { Review } from "../types/review.type";

function StatusBadge({ approved }: { approved: boolean }) {
  return (
    <View style={styles.badge}>
      <Text
        style={[
          styles.badgeText,
          { color: approved ? Colors.paidText : Colors.warning },
        ]}
      >
        {approved ? "Approved" : "Pending"}
      </Text>
    </View>
  );
}

function StarRating({ rating }: { rating: number }) {
  return (
    <View style={styles.stars}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Feather
          key={i}
          name="star"
          size={13}
          color={i < rating ? "#f59e0b" : Colors.border}
        />
      ))}
    </View>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

type Props = {
  review: Review;
  onPress?: () => void;
};

export function ReviewRow({ review, onPress }: Props) {
  const date = review.createdAt
    ? new Date(review.createdAt).toLocaleDateString()
    : "—";

  const clipped =
    (review.review ?? "").length > 90
      ? `${(review.review ?? "").slice(0, 90)}…`
      : (review.review ?? "—");

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onPress}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initials(review.authorName)}</Text>
      </View>

      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={styles.author} numberOfLines={1}>
            {review.authorName}
          </Text>
          <StatusBadge approved={review.isApproved} />
        </View>

        <View style={styles.ratingRow}>
          <StarRating rating={review.rating} />
          <Text style={styles.date}>{date}</Text>
        </View>

        <Text style={styles.reviewText} numberOfLines={2}>
          {clipped}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  rowPressed: { backgroundColor: Colors.muted },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avatarText: { fontSize: 14, fontWeight: "700", color: Colors.primary },
  info: { flex: 1, gap: 4 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  author: {
    fontSize: 15,
    fontWeight: "700",
    color: Colors.foreground,
    flex: 1,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stars: { flexDirection: "row", gap: 2 },
  date: { fontSize: 12, color: Colors.foregroundMuted },
  reviewText: { fontSize: 13, color: Colors.foreground, lineHeight: 19 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "700" },
});
