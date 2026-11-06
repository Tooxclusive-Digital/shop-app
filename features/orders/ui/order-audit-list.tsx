import { View, Text, Pressable, StyleSheet } from "react-native";
import { useState } from "react";
import type { OrderEvent } from "../types/order.type";
import { FormattedDateTime } from "@/shared/utils/format-date";
import { Colors } from "@/shared/constants/colors";

export function formatType(type: string | null | undefined) {
  if (!type) return "Update";
  return type.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function OrderAuditList({ events }: { events: OrderEvent[] }) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? events : events.slice(0, 3);

  return (
    <View style={styles.list}>
      {visible.map((e, i) => (
        <View
          key={e.id}
          style={[styles.event, i < visible.length - 1 && styles.eventBorder]}
        >
          <View style={styles.dot} />
          <View style={styles.eventContent}>
            <Text style={styles.eventType}>{formatType(e.type)}</Text>
            {e.fromStatus && e.toStatus && (
              <Text style={styles.eventStatus}>
                {e.fromStatus} → {e.toStatus}
              </Text>
            )}
            {!!e.message && <Text style={styles.eventMessage}>{e.message}</Text>}
            <Text style={styles.eventDate}>
              {e.createdAt ? <FormattedDateTime date={e.createdAt} /> : "—"}
            </Text>
          </View>
        </View>
      ))}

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
  eventStatus: {
    fontSize: 11,
    color: Colors.placeholder,
    fontFamily: "monospace",
  },
  eventMessage: { fontSize: 14, color: Colors.foreground },
  eventDate: { fontSize: 11, color: Colors.placeholder },
  showMore: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: "600",
    paddingVertical: 8,
    textAlign: "center",
  },
});
