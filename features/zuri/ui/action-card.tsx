import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Colors } from "@/shared/constants/colors";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { openZuriLink } from "../lib/admin-link-map";
import type { AssistantActionCard } from "../types/types";

// Rows shown before "Show all".
const ROWS_SHOWN = 6;

// What a change touches, refreshed once it's made or undone so the
// screens behind show the new figures.
const TOUCHED_QUERIES = [
  "products",
  "product",
  "product-variants",
  "product-options",
  "collections",
  "inventory",
  "orders",
  "quotes",
  "customers",
  "billing",
];

type Verb = "confirm" | "cancel" | "undo";

// A row whose values don't fit on one line beside its label reads as text.
const isLong = (row: { before: string; after: string }) =>
  row.before.length + row.after.length > 36;
// "—": the field had nothing before (a new product or variant).
const isNew = (before: string) => before === "—" || before === "New";
// Product copy is saved as HTML; the card shows its words.
const plain = (html: string) =>
  html
    .replace(/<\/(p|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\n{2,}/g, "\n")
    .trim();

const STATUS_LABEL: Record<string, string> = {
  pending: "Needs your OK",
  running: "Saving…",
  undoing: "Undoing…",
  cancelled: "Cancelled",
  expired: "Expired",
  failed: "Not done",
  undone: "Undone",
};

const OUTCOME: Record<string, string> = {
  undoing: "Undoing…",
  cancelled: "Cancelled. Nothing changed.",
  expired: "Expired. Nothing changed; ask again for a fresh card.",
  failed: "Not done. Nothing changed.",
  undone: "Undone. Put back as it was.",
};

/**
 * A change the AI Assistant prepared, as admin's AssistantActionCardView:
 * each row before → after, any warnings, then Confirm and Cancel. Nothing
 * changes until Confirm; once done, Undo stays for five minutes. Its state
 * is the server's: a card drawn again asks for its status, so a confirmed
 * card never offers Confirm again.
 */
export function ActionCard({ card: initial }: { card: AssistantActionCard }) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const cardKey = ["assistant-action", initial.id] as const;
  const { data: card = initial } = useQuery({
    queryKey: cardKey,
    queryFn: async () => {
      const res = await axios.get(`/api/admin/assistant/actions/${initial.id}`);
      return (res.data?.data ?? res.data) as AssistantActionCard;
    },
    initialData: initial,
    initialDataUpdatedAt: 0,
  });
  const [showAll, setShowAll] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const now = useNow(card);

  const act = useMutation({
    mutationFn: async (verb: Verb) => {
      const res = await axios.post(
        `/api/admin/assistant/actions/${card.id}/${verb}`,
      );
      return (res.data?.data ?? res.data) as AssistantActionCard;
    },
    onMutate: () => setProblem(null),
    onSuccess: (next, verb) => {
      queryClient.setQueryData(cardKey, next);
      if (verb !== "cancel") {
        for (const key of TOUCHED_QUERIES) {
          void queryClient.invalidateQueries({ queryKey: [key] });
        }
      }
    },
    onError: (err) =>
      setProblem(getApiErrorMessage(err) ?? "That didn't go through. Try again."),
  });

  const expired =
    card.status === "expired" ||
    (card.status === "pending" && Date.parse(card.expiresAt) <= now);
  const status = expired ? "expired" : card.status;
  const canUndo =
    status === "confirmed" &&
    !!card.undoUntil &&
    Date.parse(card.undoUntil) > now;
  const busy = act.isPending || status === "running" || status === "undoing";
  const longText = card.kind === "product_copy";
  const rows = showAll
    ? card.preview.rows
    : card.preview.rows.slice(0, ROWS_SHOWN);
  const hidden = card.preview.rows.length - rows.length;

  return (
    <View style={styles.card} accessibilityLabel={card.title}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={styles.title}>{card.title}</Text>
          <Text style={styles.summary}>{card.preview.summary}</Text>
        </View>
        {status === "confirmed" ? (
          <View style={styles.done}>
            <Feather name="check" size={13} color={Colors.success} />
            <Text style={styles.doneText}>Done</Text>
          </View>
        ) : (
          <Text
            style={[styles.statusText, status === "failed" && styles.error]}
          >
            {STATUS_LABEL[status] ?? status}
          </Text>
        )}
      </View>

      {rows.map((row, i) => {
        const long = longText || isLong(row);
        const label = (
          <Text
            style={[
              long ? styles.rowLabelLong : styles.rowLabel,
              !!row.href && !long && styles.link,
            ]}
            numberOfLines={1}
            onPress={row.href && !long ? () => openZuriLink(row.href!) : undefined}
            suppressHighlighting
          >
            {row.label}
          </Text>
        );
        return (
          <View
            key={`${row.label}-${i}`}
            style={[styles.row, long ? styles.rowLong : styles.rowInline]}
          >
            {label}
            {long ? (
              <>
                <Text style={styles.after} numberOfLines={4}>
                  {plain(row.after)}
                </Text>
                {row.before && !isNew(row.before) ? (
                  <Text style={styles.before} numberOfLines={2}>
                    Now: {plain(row.before)}
                  </Text>
                ) : null}
              </>
            ) : isNew(row.before) ? (
              <Text style={styles.afterInline}>{row.after}</Text>
            ) : (
              <Text style={styles.beforeInline}>
                {row.before} →{" "}
                <Text style={styles.afterInline}>{row.after}</Text>
              </Text>
            )}
          </View>
        );
      })}
      {hidden > 0 ? (
        <Pressable onPress={() => setShowAll(true)} style={styles.row}>
          <Text style={styles.link}>Show all {card.preview.rows.length}</Text>
        </Pressable>
      ) : null}

      {card.preview.warnings.length > 0 && status === "pending" ? (
        <View style={[styles.row, styles.warnings]}>
          {card.preview.warnings.map((w) => (
            <View key={w} style={styles.warning}>
              <Feather name="alert-triangle" size={13} color={Colors.warning} />
              <Text style={styles.warningText}>{w}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={[styles.row, styles.actions]}>
        {status === "pending" || status === "running" ? (
          <>
            <Pressable
              onPress={() => act.mutate("confirm")}
              disabled={busy}
              style={[styles.primaryBtn, busy && styles.dim]}
              accessibilityRole="button"
            >
              {busy ? <ActivityIndicator size="small" color="#fff" /> : null}
              <Text style={styles.primaryText}>Confirm</Text>
            </Pressable>
            <Pressable
              onPress={() => act.mutate("cancel")}
              disabled={busy}
              style={styles.ghostBtn}
              accessibilityRole="button"
            >
              <Text style={styles.ghostText}>Cancel</Text>
            </Pressable>
            <Text style={styles.note}>Nothing changes until you confirm.</Text>
          </>
        ) : (
          <>
            <Text style={[styles.note, styles.flex]}>
              {status === "confirmed"
                ? canUndo
                  ? "Changed. You can undo it for 5 minutes."
                  : "Changed."
                : OUTCOME[status]}
            </Text>
            {canUndo || status === "undoing" ? (
              <Pressable
                onPress={() => act.mutate("undo")}
                disabled={busy}
                style={[styles.outlineBtn, busy && styles.dim]}
                accessibilityRole="button"
              >
                {busy ? (
                  <ActivityIndicator size="small" color={Colors.foreground} />
                ) : null}
                <Text style={styles.outlineText}>Undo</Text>
              </Pressable>
            ) : null}
          </>
        )}
      </View>

      {problem || card.error ? (
        <Text
          style={[
            styles.row,
            styles.problem,
            (status === "failed" || !!problem) && styles.error,
          ]}
        >
          {problem ?? card.error}
        </Text>
      ) : null}
    </View>
  );
}

// Re-renders when a pending card expires or Undo's five minutes run out,
// so the buttons go without a reload.
function useNow(card: AssistantActionCard) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const next = [card.expiresAt, card.undoUntil]
      .filter((t): t is string => !!t)
      .map((t) => Date.parse(t) - Date.now())
      .filter((ms) => ms > 0);
    if (!next.length) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(...next) + 50);
    return () => clearTimeout(timer);
  }, [card.expiresAt, card.undoUntil, now]);
  return now;
}

const styles = StyleSheet.create({
  card: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    backgroundColor: Colors.background,
    overflow: "hidden",
  },
  head: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
  },
  headText: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  summary: { fontSize: 12, color: Colors.foregroundMuted },
  statusText: { fontSize: 12, fontWeight: "600", color: Colors.foregroundMuted },
  done: { flexDirection: "row", alignItems: "center", gap: 3 },
  doneText: { fontSize: 12, fontWeight: "600", color: Colors.success },
  row: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  rowInline: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 10,
  },
  rowLong: { gap: 4 },
  rowLabel: { flexShrink: 1, fontSize: 13, color: Colors.foreground },
  rowLabelLong: { fontSize: 12, fontWeight: "600", color: Colors.foregroundMuted },
  link: { color: Colors.primary, fontWeight: "600", fontSize: 13 },
  after: { fontSize: 13, lineHeight: 18, color: Colors.foreground },
  before: { fontSize: 12, color: Colors.foregroundMuted },
  beforeInline: {
    fontSize: 13,
    color: Colors.foregroundMuted,
    fontVariant: ["tabular-nums"],
  },
  afterInline: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
    fontVariant: ["tabular-nums"],
  },
  warnings: { gap: 4 },
  warning: { flexDirection: "row", gap: 6, alignItems: "flex-start" },
  warningText: { flex: 1, fontSize: 12, color: Colors.warning },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  flex: { flex: 1 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: Colors.primary,
  },
  primaryText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  ghostBtn: { height: 36, paddingHorizontal: 10, justifyContent: "center" },
  ghostText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  outlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  outlineText: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  dim: { opacity: 0.6 },
  note: { fontSize: 12, color: Colors.foregroundMuted },
  problem: { fontSize: 12, color: Colors.foregroundMuted },
  error: { color: Colors.error },
});
