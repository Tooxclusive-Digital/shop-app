import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { RequiredMark } from "@/shared/ui/required-mark";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

const CATEGORIES = [
  { value: "bug", label: "Bug report", icon: "alert-triangle" as const },
  { value: "feature", label: "Feature request", icon: "star" as const },
  { value: "ux", label: "Design / UX", icon: "layout" as const },
  {
    value: "performance",
    label: "Performance",
    icon: "activity" as const,
  },
  {
    value: "other",
    label: "Other",
    icon: "message-circle" as const,
  },
];

export function FeedbackScreen() {
  const contentWidth = useContentWidth();
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const { activeStoreId } = useStoreScope();

  const [category, setCategory] = useState("other");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!message.trim()) {
      setError("Please enter your feedback");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await axios.post("/api/support/feedback", {
        category,
        message: message.trim(),
        storeId: activeStoreId ?? undefined,
        userEmail: session?.user?.email ?? undefined,
        platform: "mobile",
        appVersion: "1.0.0",
      });
      setSubmitted(true);
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ?? "Could not send feedback — please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="Send Feedback" />
        <View style={styles.successContainer}>
          <View style={styles.successIcon}>
            <Feather name="check-circle" size={56} color={Colors.primary} />
          </View>
          <Text style={styles.successTitle}>Feedback sent!</Text>
          <Text style={styles.successSub}>
            Thanks for taking the time. We read every piece of feedback and use
            it to improve SalesCenta.
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.anotherBtn,
              pressed && { opacity: 0.8 },
            ]}
            onPress={() => {
              setSubmitted(false);
              setMessage("");
              setCategory("other");
            }}
          >
            <Text style={styles.anotherBtnText}>Send another</Text>
          </Pressable>
        </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={styles.flex}
    >
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="Send Feedback" />
        <KeyboardAwareScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.intro}>
            We'd love to hear what's working, what's not, or what you'd like to
            see next.
          </Text>

          {/* Category */}
          <Text style={styles.label}>Category</Text>
          <View style={styles.categoryGrid}>
            {CATEGORIES.map((c) => (
              <Pressable
                key={c.value}
                style={[
                  styles.categoryBtn,
                  category === c.value && styles.categoryBtnActive,
                ]}
                onPress={() => setCategory(c.value)}
              >
                <Feather
                  name={c.icon}
                  size={20}
                  color={
                    category === c.value ? Colors.primary : Colors.placeholder
                  }
                />
                <Text
                  style={[
                    styles.categoryBtnText,
                    category === c.value && styles.categoryBtnTextActive,
                  ]}
                >
                  {c.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Message */}
          <Text style={styles.label}>Your Feedback<RequiredMark /></Text>
          <TextInput
            style={styles.textArea}
            value={message}
            onChangeText={(t) => {
              setMessage(t);
              setError(null);
            }}
            placeholder="Tell us what's on your mind…"
            placeholderTextColor={Colors.placeholder}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
            maxLength={1000}
          />
          <Text style={styles.charCount}>{message.length}/1000</Text>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Pressable
            style={({ pressed }) => [
              styles.submitBtn,
              submitting && styles.submitBtnDisabled,
              pressed && !submitting && { opacity: 0.85 },
            ]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Feather name="send" size={18} color="#fff" />
            )}
            <Text style={styles.submitBtnText}>
              {submitting ? "Sending…" : "Send Feedback"}
            </Text>
          </Pressable>

          <View style={{ height: 40 }} />
        </KeyboardAwareScrollView>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 8 },
  intro: {
    fontSize: 15,
    color: Colors.foreground,
    fontWeight: "500",
    lineHeight: 21,
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    marginTop: 12,
    marginBottom: 8,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  categoryBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  categoryBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.placeholder,
  },
  categoryBtnTextActive: { color: Colors.primary },
  textArea: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.card,
    minHeight: 140,
    textAlignVertical: "top",
  },
  charCount: {
    fontSize: 11,
    color: Colors.subtle,
    textAlign: "right",
    marginTop: 4,
  },
  errorBox: {
    backgroundColor: Colors.errorLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
    marginTop: 4,
  },
  errorText: { fontSize: 13, color: Colors.error },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 8,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { fontSize: 15, fontWeight: "600", color: "#fff" },
  successContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 12,
  },
  successIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "600",
    color: Colors.foreground,
  },
  successSub: {
    fontSize: 14,
    color: Colors.placeholder,
    textAlign: "center",
    lineHeight: 21,
  },
  anotherBtn: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  anotherBtnText: { fontSize: 14, fontWeight: "600", color: Colors.primary },
});
