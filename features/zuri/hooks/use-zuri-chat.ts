import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { AssistantActionCard, ZuriMessage } from "../types/types";

const INITIAL_MESSAGES: ZuriMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    content:
      "Hi, I'm your AI Assistant. Ask me anything about your store: orders, stock, customers, or how to do something.",
  },
];

/** A saved chat in the list (backend #256): titled by its first question,
 * kept 90 days. */
export type ZuriChat = { id: string; title: string | null; updatedAt: string };

type Turn = {
  role: "user" | "assistant";
  content: string;
  logId?: string | null;
  feedback?: "good" | "bad" | null;
  actions?: AssistantActionCard[];
};

const toMessages = (turns: Turn[]): ZuriMessage[] =>
  turns.map((turn) => ({
    id: `${Date.now()}-${Math.random()}`,
    role: turn.role,
    content: turn.content,
    logId: turn.logId ?? null,
    feedback: turn.feedback ?? null,
    actions: turn.actions,
  }));

/**
 * The AI Assistant's conversation. `chatId` opens a saved chat; without
 * it, the latest chat from the last day carries on, as before. New chat
 * starts an empty one, saved once its first answer arrives.
 */
export function useZuriChat(
  activeStoreId: string | undefined,
  chatId?: string,
) {
  const axios = useAxiosAuth();

  const [messages, setMessages] = useState<ZuriMessage[]>(INITIAL_MESSAGES);
  // The chat the next question goes to; null with startNew false carries
  // on the latest one, as the backend does for clients that send neither.
  const [sessionId, setSessionId] = useState<string | null>(chatId ?? null);
  const [startNew, setStartNew] = useState(false);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const listRef = useRef<{ scrollToEnd: (opts?: { animated?: boolean }) => void }>(null);

  useEffect(() => {
    if (!activeStoreId) return;

    let cancelled = false;
    setIsLoadingHistory(true);

    const load = chatId
      ? axios
          .get(`/api/admin/assistant/sessions/${chatId}`, {
            params: { storeId: activeStoreId },
          })
          .then((res) => {
            const chat = res.data?.data ?? res.data;
            return (chat?.turns ?? []) as Turn[];
          })
      : axios
          .get("/api/admin/assistant/history", {
            params: { storeId: activeStoreId },
          })
          .then((res) => (res.data?.data ?? res.data ?? []) as Turn[]);

    load
      .then((history) => {
        if (cancelled) return;
        if (history.length > 0) setMessages(toMessages(history));
      })
      .catch(() => {
        // No history yet, or it expired/failed to load — start fresh.
      })
      .finally(() => {
        if (!cancelled) setIsLoadingHistory(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStoreId, chatId]);

  useEffect(() => {
    listRef.current?.scrollToEnd({ animated: true });
  }, [messages, isSending]);

  const sendMessage = async (override?: string) => {
    const text = (override ?? draft).trim();
    if (!text || isSending) return;

    if (!activeStoreId) {
      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-u`, role: "user", content: text },
        {
          id: `${Date.now()}-a`,
          role: "assistant",
          content: "Select a store first, then ask me again.",
        },
      ]);
      setDraft("");
      return;
    }

    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, role: "user", content: text },
    ]);
    setDraft("");
    setIsSending(true);

    try {
      const res = await axios.post("/api/admin/assistant/chat", {
        storeId: activeStoreId,
        message: text,
        channel: "mobile",
        // This build shows change cards with Confirm (backend
        // feat/app-2.0.2-support); "mobile" still picks the app's how-tos.
        cards: true,
        ...(sessionId ? { sessionId } : startNew ? { newSession: true } : {}),
      });

      const data = res.data?.data ?? res.data;
      // Later questions go to the same chat.
      if (data?.sessionId) {
        setSessionId(data.sessionId);
        setStartNew(false);
      }
      const content: string =
        data?.reply ?? data?.message ?? data?.content ?? "";
      const logId: string | null = data?.logId ?? null;
      const actions: AssistantActionCard[] | undefined = Array.isArray(
        data?.actions,
      )
        ? data.actions
        : undefined;

      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-a`,
          role: "assistant",
          content: content || "Sorry, I didn't get a response for that.",
          logId,
          actions,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-a`,
          role: "assistant",
          content: "Something went wrong answering that — try again.",
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const sendFeedback = async (messageId: string, rating: "good" | "bad") => {
    const target = messages.find((m) => m.id === messageId);
    if (!target?.logId) return;

    const nextRating = target.feedback === rating ? null : rating;
    const previousRating = target.feedback ?? null;

    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, feedback: nextRating } : m)),
    );

    try {
      await axios.post("/api/admin/assistant/feedback", {
        storeId: activeStoreId,
        logId: target.logId,
        rating: nextRating ?? rating,
      });
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, feedback: previousRating } : m,
        ),
      );
    }
  };

  /** An empty chat; the next question starts a new saved one. */
  const newChat = () => {
    setMessages(INITIAL_MESSAGES);
    setSessionId(null);
    setStartNew(true);
    setDraft("");
  };

  return {
    newChat,
    messages,
    draft,
    setDraft,
    isSending,
    isLoadingHistory,
    listRef,
    sendMessage,
    sendFeedback,
  };
}

/** This person's saved chats in the store, newest first. */
export function useZuriChats(activeStoreId: string | undefined) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: ["assistant", "chats", activeStoreId],
    enabled: !!activeStoreId,
    queryFn: async () => {
      const res = await axios.get("/api/admin/assistant/sessions", {
        params: { storeId: activeStoreId },
      });
      return (res.data?.data ?? res.data ?? []) as ZuriChat[];
    },
  });
}
