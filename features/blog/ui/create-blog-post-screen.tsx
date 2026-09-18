import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useRef } from "react";
import { router } from "expo-router";
import {
  RichEditor,
  RichToolbar,
  actions,
} from "react-native-pell-rich-editor";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { Button } from "@/shared/ui/button";
import { useCreateBlogPost } from "../hooks/use-blog-posts";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { RequiredMark } from "@/shared/ui/required-mark";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

export function CreateBlogPostScreen() {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const createMutation = useCreateBlogPost();
  const richEditor = useRef<RichEditor>(null);

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    setError(null);
    try {
      const post = await createMutation.mutateAsync({
        title: title.trim(),
        slug: title.trim(),
        excerpt: excerpt.trim() || null,
        content: content || "<p></p>",
        status,
        storeId: activeStoreId ?? undefined,
      });
      // Navigate to edit screen so they can add cover image + full content
      router.replace(`/(screens)/blog/${post.id}/edit` as any);
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ?? "Could not create post — please try again.",
      );
    }
  };

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={styles.flex}
    >
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="New Blog Post"
          right={
            <Pressable
              style={({ pressed }) => [
                styles.saveBtn,
                pressed && { opacity: 0.8 },
              ]}
              onPress={handleCreate}
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.saveBtnText}>Create</Text>
              )}
            </Pressable>
          }
        />


        <KeyboardAwareScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          <Text style={styles.label}>Title<RequiredMark /></Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Post title"
            placeholderTextColor={Colors.placeholder}
            autoCapitalize="sentences"
            autoFocus
          />

          <Text style={styles.label}>Excerpt</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={excerpt}
            onChangeText={setExcerpt}
            placeholder="Short summary (optional)"
            placeholderTextColor={Colors.placeholder}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          <Text style={styles.label}>Content</Text>
          <View style={styles.editorWrapper}>
            <RichToolbar
              editor={richEditor}
              actions={[
                actions.setBold,
                actions.setItalic,
                actions.setUnderline,
                actions.heading1,
                actions.heading2,
                actions.insertBulletsList,
                actions.insertOrderedList,
                actions.insertLink,
                actions.blockquote,
                actions.undo,
                actions.redo,
              ]}
              style={styles.toolbar}
              iconTint={Colors.foreground}
              selectedIconTint={Colors.primary}
              selectedButtonStyle={{ backgroundColor: Colors.primaryLight }}
            />
            <RichEditor
              ref={richEditor}
              onChange={(html) => setContent(html)}
              placeholder="Write your post…"
              style={styles.editor}
              editorStyle={{
                backgroundColor: Colors.card,
                color: Colors.foreground,
                placeholderColor: Colors.placeholder,
                contentCSSText: `
                font-family: -apple-system, sans-serif;
                font-size: 15px;
                line-height: 1.6;
                padding: 12px;
              `,
              }}
              useContainer
              scrollEnabled={false}
            />
          </View>

          <Text style={styles.label}>Status</Text>
          <View style={styles.statusRow}>
            {(["draft", "published"] as const).map((s) => (
              <Pressable
                key={s}
                style={[
                  styles.statusBtn,
                  status === s && styles.statusBtnActive,
                ]}
                onPress={() => setStatus(s)}
              >
                <Text
                  style={[
                    styles.statusBtnText,
                    status === s && styles.statusBtnTextActive,
                  ]}
                >
                  {s === "draft" ? "Draft" : "Published"}
                </Text>
              </Pressable>
            ))}
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button
            onPress={handleCreate}
            loading={createMutation.isPending}
            style={styles.submitBtn}
          >
            Create Post
          </Button>

          {/* <View style={{ height: 40 }} /> */}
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
  scrollContent: { padding: 16, gap: 4 },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.primary,
    borderRadius: 10,
  },
  saveBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  label: {
    fontSize: 12,
    fontWeight: "600",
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
    backgroundColor: Colors.card,
  },
  textArea: { height: 80, paddingTop: 12 },
  editorWrapper: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    overflow: "hidden",
    minHeight: 300,
  },
  toolbar: {
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  editor: {
    minHeight: 260,
    backgroundColor: Colors.card,
  },
  statusRow: { flexDirection: "row", gap: 10 },
  statusBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
    backgroundColor: Colors.background,
  },
  statusBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  statusBtnText: { fontSize: 13, fontWeight: "600", color: Colors.placeholder },
  statusBtnTextActive: { color: Colors.primary },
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
