import { useEffect, useRef, useState } from "react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { ZuriMessage } from "../types/types";

const INITIAL_MESSAGES: ZuriMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    content:
      "Hi, I'm your AI Assistant. Ask me anything about your store: orders, stock, customers, or how to do something.",
  },
];

export function useZuriChat(activeStoreId: string | undefined) {
  const axios = useAxiosAuth();

  const [messages, setMessages] = useState<ZuriMessage[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const listRef = useRef<{ scrollToEnd: (opts?: { animated?: boolean }) => void }>(null);

  useEffect(() => {
    if (!activeStoreId) return;

    let cancelled = false;
    setIsLoadingHistory(true);

    axios
      .get("/api/admin/assistant/history", {
        params: { storeId: activeStoreId },
      })
      .then((res) => {
        if (cancelled) return;
        const history: {
          role: "user" | "assistant";
          content: string;
          logId?: string | null;
          feedback?: "good" | "bad" | null;
        }[] = res.data?.data ?? res.data ?? [];

        if (history.length > 0) {
          setMessages(
            history.map((turn) => ({
              id: `${Date.now()}-${Math.random()}`,
              role: turn.role,
              content: turn.content,
              logId: turn.logId ?? null,
              feedback: turn.feedback ?? null,
            })),
          );
        }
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
  }, [activeStoreId]);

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
      });

      const data = res.data?.data ?? res.data;
      const content: string =
        data?.reply ?? data?.message ?? data?.content ?? "";
      const logId: string | null = data?.logId ?? null;

      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-a`,
          role: "assistant",
          content: content || "Sorry, I didn't get a response for that.",
          logId,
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

  return {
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
