import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { Review } from "../types/review.type";

function StatusBadge({ approved }: { approved: boolean }) {
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: approved ? Colors.paidBg : Colors.warningLight },
      ]}
    >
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
        <Ionicons
          key={i}
          name={i < rating ? "star" : "star-outline"}
          size={12}
          color={i < rating ? "#f59e0b" : Colors.border}
        />
      ))}
    </View>
  );
}

type Props = {
  review: Review;
  onPress: () => void;
};

export function ReviewRow({ review, onPress }: Props) {
  const date = review.createdAt
    ? new Date(review.createdAt).toLocaleDateString()
    : "—";

  const clipped =
    (review.review ?? "").length > 80
      ? `${(review.review ?? "").slice(0, 80)}…`
      : (review.review ?? "—");

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={styles.author} numberOfLines={1}>
            {review.authorName}
          </Text>
          <StatusBadge approved={review.isApproved} />
        </View>
        <StarRating rating={review.rating} />
        <Text style={styles.reviewText} numberOfLines={2}>
          {clipped}
        </Text>
        <Text style={styles.meta}>
          {review.authorEmail} · {date}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={Colors.subtle} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  pressed: { backgroundColor: Colors.muted },
  info: { flex: 1, gap: 4 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  author: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    flex: 1,
  },
  stars: { flexDirection: "row", gap: 2 },
  reviewText: { fontSize: 12, color: Colors.foregroundMuted, lineHeight: 18 },
  meta: { fontSize: 11, color: Colors.placeholder },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "600" },
});
