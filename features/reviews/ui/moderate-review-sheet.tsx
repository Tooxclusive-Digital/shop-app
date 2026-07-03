import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useUpdateReview } from "../hooks/use-reviews";
import { Button } from "@/shared/ui/button";
import { Colors } from "@/shared/constants/colors";
import type { Review } from "../types/review.type";

type Props = {
  open: boolean;
  onClose: () => void;
  review: Review | null;
};

function StarPicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <View style={styles.starPicker}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Pressable key={i} onPress={() => onChange(i + 1)} hitSlop={8}>
          <Ionicons
            name={i < value ? "star" : "star-outline"}
            size={28}
            color={i < value ? "#f59e0b" : Colors.border}
          />
        </Pressable>
      ))}
    </View>
  );
}

export function ModerateReviewSheet({ open, onClose, review }: Props) {
  const updateReview = useUpdateReview(review?.id ?? "");

  const [isApproved, setIsApproved] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [moderationNote, setModerationNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && review) {
      setIsApproved(review.isApproved);
      setRating(review.rating);
      setReviewText(review.review ?? "");
      setModerationNote(review.moderationNote ?? "");
      setError(null);
    }
  }, [open, review]);

  const handleSave = async () => {
    setError(null);
    try {
      await updateReview.mutateAsync({
        isApproved,
        rating,
        review: reviewText,
        moderationNote,
      });
      onClose();
    } catch (e: any) {
      setError(e.message ?? "Failed to update review");
    }
  };

  if (!review) return null;

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.sheet}
      >
        <View style={styles.handle} />
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Moderate Review</Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {review.authorName} · {review.authorEmail}
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
          {/* Approved toggle */}
          <Pressable
            style={[styles.approveRow, isApproved && styles.approveRowActive]}
            onPress={() => setIsApproved(!isApproved)}
          >
            <View>
              <Text
                style={[
                  styles.approveLabel,
                  isApproved && styles.approveLabelActive,
                ]}
              >
                {isApproved ? "Approved" : "Pending Approval"}
              </Text>
              <Text style={styles.approveDesc}>
                {isApproved
                  ? "Review is visible to customers"
                  : "Review is hidden from customers"}
              </Text>
            </View>
            <View style={[styles.toggle, isApproved && styles.toggleActive]}>
              <View
                style={[
                  styles.toggleThumb,
                  isApproved && styles.toggleThumbActive,
                ]}
              />
            </View>
          </Pressable>

          {/* Star rating */}
          <Text style={styles.label}>Rating</Text>
          <StarPicker value={rating} onChange={setRating} />

          {/* Review text */}
          <Text style={styles.label}>Review</Text>
          <TextInput
            style={[styles.input, styles.inputMultiline]}
            value={reviewText}
            onChangeText={setReviewText}
            multiline
            numberOfLines={4}
            placeholderTextColor={Colors.placeholder}
          />

          {/* Moderation note */}
          <Text style={styles.label}>Moderation Note (internal)</Text>
          <TextInput
            style={styles.input}
            value={moderationNote}
            onChangeText={setModerationNote}
            placeholder="Internal note..."
            placeholderTextColor={Colors.placeholder}
          />

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button
            onPress={handleSave}
            loading={updateReview.isPending}
            style={styles.submitBtn}
          >
            Save Changes
          </Button>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.black40 },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: "center",
    marginTop: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  title: { fontSize: 17, fontWeight: "700", color: Colors.foreground },
  subtitle: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  body: { padding: 16 },
  approveRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 12,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 4,
  },
  approveRowActive: {
    backgroundColor: Colors.paidBg,
    borderColor: Colors.success,
  },
  approveLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  approveLabelActive: { color: Colors.success },
  approveDesc: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  toggle: {
    width: 44,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.border,
    padding: 2,
    justifyContent: "center",
  },
  toggleActive: { backgroundColor: Colors.success },
  toggleThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.card,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  toggleThumbActive: { alignSelf: "flex-end" },
  starPicker: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.muted,
  },
  inputMultiline: {
    height: 100,
    paddingTop: 12,
    textAlignVertical: "top",
  },
  errorBox: {
    marginTop: 12,
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  errorText: { fontSize: 13, color: Colors.error },
  submitBtn: { marginTop: 20 },
});
