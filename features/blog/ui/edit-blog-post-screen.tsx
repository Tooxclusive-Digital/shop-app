import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Toggle } from "@/shared/ui/toggle";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useEffect, useRef } from "react";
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
import { useGetBlogPost, useUpdateBlogPost } from "../hooks/use-blog-posts";
import { BlogCoverImage } from "./blog-cover-image";
import { SkeletonDetailCard } from "@/shared/ui/skeleton";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { RequiredMark } from "@/shared/ui/required-mark";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

type Props = { postId: string };

export function EditBlogPostScreen({ postId }: Props) {
  const contentWidth = useContentWidth();
  const { data: post, isLoading } = useGetBlogPost(postId);
  const updateMutation = useUpdateBlogPost(postId);
  const richEditor = useRef<RichEditor>(null);

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [isFeatured, setIsFeatured] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!post) return;
    setTitle(post.title ?? "");
    setExcerpt(post.excerpt ?? "");
    setContent(post.content ?? "");
    setSeoTitle(post.seoTitle ?? "");
    setSeoDescription(post.seoDescription ?? "");
    setStatus(post.status ?? "draft");
    setIsFeatured(!!post.isFeatured);
    setTimeout(() => {
      richEditor.current?.setContentHTML(post.content ?? "");
    }, 300);
  }, [post]);

  const handleSave = async () => {
    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    setError(null);
    try {
      await updateMutation.mutateAsync({
        title: title.trim(),
        excerpt: excerpt.trim() || null,
        content,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
        status,
        isFeatured,
      });
      router.back();
    } catch (e: any) {
      setError(getApiErrorMessage(e) ?? "Could not save — please try again.");
    }
  };

  if (isLoading || !post) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
          <WashHeader title="Edit Post" />

          <KeyboardAwareScrollView contentContainerStyle={styles.scrollContent}>
            <SkeletonDetailCard rows={4} />
            <SkeletonDetailCard rows={3} />
          </KeyboardAwareScrollView>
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
        <WashHeader
          title="Edit Post"
          right={
            <Pressable
              style={({ pressed }) => [
                styles.saveBtn,
                pressed && { opacity: 0.8 },
              ]}
              onPress={handleSave}
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.saveBtnText}>Save</Text>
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
          {/* Cover image */}
          <BlogCoverImage postId={postId} imageUrl={post.coverImageUrl} />

          {/* Basic */}
          <Text style={styles.label}>Title<RequiredMark /></Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Post title"
            placeholderTextColor={Colors.placeholder}
            autoCapitalize="sentences"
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

          {/* Rich editor */}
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
              initialContentHTML={post.content ?? ""}
              onChange={(html) => setContent(html)}
              placeholder="Write your post…"
              style={styles.editor}
              editorStyle={{
                backgroundColor: Colors.muted,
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

          {/* Status */}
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

          {/* Featured */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleLabel}>Featured</Text>
              <Text style={styles.toggleSub}>Show in featured sections</Text>
            </View>
            <Toggle
              value={isFeatured}
              onValueChange={setIsFeatured}
              thumbColor="#fff"
            />
          </View>

          {/* SEO */}
          <View style={styles.seoSection}>
            <Text style={styles.sectionHeading}>Search & sharing (SEO)</Text>

            <Text style={styles.label}>SEO Title</Text>
            <TextInput
              style={styles.input}
              value={seoTitle}
              onChangeText={setSeoTitle}
              placeholder="Defaults to post title"
              placeholderTextColor={Colors.placeholder}
            />
            <Text style={styles.charCount}>{seoTitle.length}/70</Text>

            <Text style={styles.label}>SEO Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={seoDescription}
              onChangeText={setSeoDescription}
              placeholder="Defaults to first 160 chars of content"
              placeholderTextColor={Colors.placeholder}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
            <Text style={styles.charCount}>{seoDescription.length}/160</Text>

            <Text style={styles.label}>Permalink</Text>
            <View style={styles.slugBox}>
              <Text style={styles.slugText} numberOfLines={1}>
                /{post.slug}
              </Text>
            </View>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button
            onPress={handleSave}
            loading={updateMutation.isPending}
            style={styles.submitBtn}
          >
            Save Changes
          </Button>

          <View style={{ height: 40 }} />
        </KeyboardAwareScrollView>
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
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    padding: 14,
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  toggleInfo: { gap: 2 },
  toggleLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  toggleSub: { fontSize: 12, color: Colors.placeholder },
  seoSection: {
    marginTop: 24,
    padding: 16,
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
  },
  charCount: {
    fontSize: 11,
    color: Colors.subtle,
    textAlign: "right",
    marginTop: 4,
  },
  slugBox: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: Colors.muted,
  },
  slugText: { fontSize: 13, color: Colors.placeholder },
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
