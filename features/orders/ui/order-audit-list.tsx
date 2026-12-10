import { View, Text, Pressable, StyleSheet } from "react-native";
import { useState } from "react";
import type { OrderEvent } from "../types/order.type";
import { FormattedDateTime } from "@/shared/utils/format-date";
import { Colors } from "@/shared/constants/colors";
import { ORDER_STATUS_CONFIG } from "../constants/order-tabs";

/** An event's type in plain words: "item_added" → "Item added". Every
 * kind of creation reads "Order created"; "order_" is dropped where the
 * order is already the subject. */
export function formatType(type: string | null | undefined) {
  if (!type) return "Update";
  if (type === "created" || type.startsWith("created_")) return "Order created";
  // An exchange's replacement couldn't be paid with its credit.
  if (type === "exchange_credit_failed") return "Exchange credit not applied";
  const words = type
    .replace(/^order_/, "")
    .replaceAll("_", " ")
    .replace(/\bpos\b/g, "POS");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** A status in the words the order screens use. */
function statusLabel(status: string) {
  return ORDER_STATUS_CONFIG[status]?.label ?? status.replaceAll("_", " ");
}

/**
 * The message without who did it on the end. Older backends, and the
 * backend for 2.0.0 and earlier, put the name there (" · by Amaka
 * Okoye") because those builds couldn't show actorName. This build shows
 * it on the meta line, as the admin does, so it mustn't print twice.
 */
export function messageWithoutActor(
  message: string | null | undefined,
  actorName: string | null | undefined,
) {
  if (!message) return null;
  if (!actorName) return message;
  if (message === `By ${actorName}`) return null;
  const suffix = ` · by ${actorName}`;
  return message.endsWith(suffix) ? message.slice(0, -suffix.length) : message;
}

export function OrderAuditList({ events }: { events: OrderEvent[] }) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? events : events.slice(0, 3);

  return (
    <View style={styles.list}>
      {visible.map((e, i) => {
        const message = messageWithoutActor(e.message, e.actorName);
        // A status that didn't change says nothing ("Draft → Draft").
        const moved =
          !!e.fromStatus && !!e.toStatus && e.fromStatus !== e.toStatus;
        return (
          <View
            key={e.id}
            style={[styles.event, i < visible.length - 1 && styles.eventBorder]}
          >
            <View style={styles.dot} />
            <View style={styles.eventContent}>
              <Text style={styles.eventType}>{formatType(e.type)}</Text>
              {!!message && <Text style={styles.eventMessage}>{message}</Text>}
              {moved && (
                <Text style={styles.eventStatus}>
                  {statusLabel(e.fromStatus!)} → {statusLabel(e.toStatus!)}
                </Text>
              )}
              {/* Who did it and when, as the admin's Audit shows it. */}
              <Text style={styles.eventDate}>
                {e.actorName ? `${e.actorName} · ` : null}
                {e.createdAt ? <FormattedDateTime date={e.createdAt} /> : "—"}
              </Text>
            </View>
          </View>
        );
      })}

      {events.length > 3 && (
        <Pressable onPress={() => setShowAll(!showAll)}>
          <Text style={styles.showMore}>
            {showAll ? "Show less" : `Show ${events.length - 3} more`}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 0 },
  event: { flexDirection: "row", gap: 12, paddingVertical: 10 },
  eventBorder: { borderBottomWidth: 1, borderBottomColor: Colors.borderFaint },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
    marginTop: 4,
  },
  eventContent: { flex: 1, gap: 2 },
  eventType: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  eventStatus: { fontSize: 12, color: Colors.foregroundMuted },
  eventMessage: { fontSize: 14, color: Colors.foreground },
  eventDate: { fontSize: 12, color: Colors.placeholder },
  showMore: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: "600",
    paddingVertical: 8,
    textAlign: "center",
  },
});
