import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  Keyboard,
  Platform,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Markdown from "react-native-markdown-display";
import { Colors } from "@/shared/constants/colors";
import { Fonts } from "@/shared/constants/fonts";
import { WashHeader } from "@/shared/ui/wash-header";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useZuriChat } from "../hooks/use-zuri-chat";
import { openZuriLink } from "../lib/admin-link-map";
import type { ZuriMessage } from "../types/types";
import { useDismissNudge, useNudges } from "@/features/nudges/hooks/use-nudges";
import { NudgeCard } from "@/features/nudges/ui/nudge-card";
import { AiDataNotice, useAiDataNotice } from "./ai-data-notice";
import { ActionCard } from "./action-card";
import { router, useLocalSearchParams } from "expo-router";

const SUGGESTED_PROMPTS = [
  "How many orders came in this week?",
  "Which products are low on stock?",
  "What plan am I on?",
];

const markdownStyles = StyleSheet.create({
  body: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.foreground,
  },
  paragraph: { marginTop: 0, marginBottom: 4 },
  strong: { fontFamily: Fonts.semiBold },
  bullet_list: { marginBottom: 4 },
  ordered_list: { marginBottom: 4 },
  list_item: { marginBottom: 2 },
  code_inline: {
    backgroundColor: Colors.background,
    borderRadius: 4,
    paddingHorizontal: 4,
    fontSize: 13,
  },
  code_block: {
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 8,
    fontSize: 13,
  },
  fence: {
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 8,
    fontSize: 13,
  },
  link: { color: Colors.primary },
});

function MessageBubble({
  message,
  onFeedback,
}: {
  message: ZuriMessage;
  onFeedback: (rating: "good" | "bad") => void;
}) {
  const isUser = message.role === "user";
  return (
    <View style={[styles.bubbleRow, isUser && styles.bubbleRowUser]}>
      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAssistant]}>
        {isUser ? (
          <Text style={[styles.bubbleText, styles.bubbleTextUser]}>
            {message.content}
          </Text>
        ) : (
          <Markdown
            style={markdownStyles}
            onLinkPress={(url) => {
              if (openZuriLink(url)) return false; // handled in-app
              return true; // real external URL — let the OS open it
            }}
          >
            {message.content}
          </Markdown>
        )}
        {!isUser &&
          message.actions?.map((card) => (
            <ActionCard key={card.id} card={card} />
          ))}
      </View>

      {!isUser && message.logId && (
        <View style={styles.feedbackRow}>
          <Pressable
            hitSlop={8}
            onPress={() => onFeedback("good")}
            style={styles.feedbackBtn}
          >
            <Feather
              name="thumbs-up"
              size={14}
              color={message.feedback === "good" ? Colors.primary : Colors.foregroundMuted}
            />
          </Pressable>
          <Pressable
            hitSlop={8}
            onPress={() => onFeedback("bad")}
            style={styles.feedbackBtn}
          >
            <Feather
              name="thumbs-down"
              size={14}
              color={message.feedback === "bad" ? Colors.error : Colors.foregroundMuted}
            />
          </Pressable>
        </View>
      )}
    </View>
  );
}

/**
 * The AI Assistant, after its one-time data notice (AiDataNotice). The
 * chat itself mounts only once agreed, so nothing is sent before.
 */
export function ZuriScreen() {
  const { agreed, agree } = useAiDataNotice();
  if (agreed === undefined) {
    return <SafeAreaView style={styles.container} edges={["top"]} />;
  }
  if (!agreed) return <AiDataNotice onAgree={agree} />;
  return <ZuriChatScreen />;
}

function ZuriChatScreen() {
  // A saved chat opened from the Chats page (?chat=).
  const { chat } = useLocalSearchParams<{ chat?: string }>();
  // Remounted per chat, so each starts from its own turns.
  return <ZuriConversation key={chat ?? "latest"} chatId={chat} />;
}

function ZuriConversation({ chatId }: { chatId?: string }) {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const insets = useSafeAreaInsets();
  // WhatsApp-style keyboard handling: track the real keyboard height from
  // the event payload and push the input row up by exactly that amount,
  // rather than relying on KeyboardAvoidingView's `padding` behavior —
  // that measures/pads based on its own view's layout, which doesn't
  // reliably account for a FlatList as a sibling inside it, and ended up
  // leaving the input effectively pinned under the keyboard instead of
  // riding above it.
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const {
    newChat,
    messages,
    draft,
    setDraft,
    isSending,
    isLoadingHistory,
    listRef,
    sendMessage,
    sendFeedback,
  } = useZuriChat(activeStoreId as string | undefined, chatId);

  useEffect(() => {
    const showEvt = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvt = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSub = Keyboard.addListener(showEvt, (e) => {
      setKeyboardHeight(e.endCoordinates?.height ?? 0);
      // The input row rises by keyboardHeight the instant this fires —
      // re-scroll so the last message doesn't end up hidden behind it.
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    });
    const hideSub = Keyboard.addListener(hideEvt, () => setKeyboardHeight(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { data: nudges = [] } = useNudges(activeStoreId);
  const dismissNudge = useDismissNudge();

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <HeaderWash />
      {/* Capped column: title bar + content share one width; wash stays full-bleed */}
      <View style={[styles.contentColumn, contentWidth]}>
      <View style={styles.flex}>
        <WashHeader
          title="AI Assistant"
          right={
            <View style={styles.headerActions}>
              <Pressable
                onPress={() => router.push("/(screens)/zuri/chats" as never)}
                hitSlop={6}
                style={styles.headerBtn}
                accessibilityLabel="Your chats"
              >
                <Feather name="clock" size={20} color={Colors.foreground} />
              </Pressable>
              <Pressable
                onPress={newChat}
                hitSlop={6}
                style={styles.headerBtn}
                accessibilityLabel="New chat"
              >
                <Feather name="edit" size={20} color={Colors.foreground} />
              </Pressable>
            </View>
          }
        />

        {!isLoadingHistory && nudges.length > 0 && (
          <View style={styles.nudgesSection}>
            <Text style={styles.suggestionsLabel}>Things I noticed</Text>
            <View style={styles.nudgesCard}>
              {nudges.map((nudge, i) => (
                <NudgeCard
                  key={nudge.id}
                  nudge={nudge}
                  onDismiss={(id) => dismissNudge.mutate(id)}
                  bordered={i > 0}
                />
              ))}
            </View>
          </View>
        )}

        <FlatList
          ref={listRef as any}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <MessageBubble
              message={item}
              onFeedback={(rating) => sendFeedback(item.id, rating)}
            />
          )}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={
            <View>
              {isLoadingHistory && (
                <Text style={styles.hint}>Loading conversation…</Text>
              )}

              {isSending && (
                <View style={[styles.bubbleRow]}>
                  <View style={[styles.bubble, styles.bubbleAssistant]}>
                    <Text style={styles.bubbleText}>Thinking…</Text>
                  </View>
                </View>
              )}

              {!isLoadingHistory && messages.length === 1 && (
                <View style={styles.suggestions}>
                  <Text style={styles.suggestionsLabel}>Try asking</Text>
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <Pressable
                      key={prompt}
                      style={styles.suggestionBtn}
                      onPress={() => sendMessage(prompt)}
                    >
                      <Text style={styles.suggestionText}>{prompt}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          }
        />

        <View
          style={[
            styles.inputRow,
            {
              marginBottom: keyboardHeight,
              paddingBottom: keyboardHeight > 0 ? 10 : Math.max(insets.bottom, 10),
            },
          ]}
        >
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="Ask your AI Assistant..."
            placeholderTextColor={Colors.placeholder}
            multiline
            editable={!isSending}
          />
          <Pressable
            style={[styles.sendBtn, (!draft.trim() || isSending) && styles.sendBtnDisabled]}
            onPress={() => sendMessage()}
            disabled={!draft.trim() || isSending}
          >
            <Feather name="send" size={18} color="#fff" />
          </Pressable>
        </View>
      </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  headerActions: { flexDirection: "row", alignItems: "center" },
  headerBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  container: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  list: { padding: 16, gap: 12, flexGrow: 1 },
  hint: {
    fontSize: 12,
    color: Colors.foregroundMuted,
    textAlign: "center",
    marginTop: 8,
  },
  bubbleRow: { alignItems: "flex-start", marginBottom: 12 },
  bubbleRowUser: { alignItems: "flex-end" },
  bubble: {
    maxWidth: "85%",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleUser: { backgroundColor: Colors.primary },
  bubbleAssistant: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  bubbleText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.foreground,
  },
  bubbleTextUser: { color: "#fff" },
  feedbackRow: { flexDirection: "row", gap: 12, marginTop: 4, paddingHorizontal: 4 },
  feedbackBtn: { padding: 2 },
  nudgesSection: { gap: 8, marginTop: 8, paddingHorizontal: 16 },
  nudgesCard: { overflow: "hidden" },
  suggestions: { gap: 8, marginTop: 8 },
  suggestionsLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foregroundMuted,
    marginBottom: 2,
  },
  suggestionBtn: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: Colors.card,
  },
  suggestionText: { fontSize: 13, color: Colors.foregroundMuted },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.card,
  },
  input: {
    flex: 1,
    maxHeight: 100,
    minHeight: 40,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.foreground,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: { opacity: 0.5 },
});
