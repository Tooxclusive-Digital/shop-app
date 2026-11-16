import { View, Text, Pressable, StyleSheet } from "react-native";
import { useState } from "react";
import { FormattedDateTime } from "@/shared/utils/format-date";
import { Colors } from "@/shared/constants/colors";
import type {
  TransferActivity,
  TransferActivityItemChange,
} from "../types/transfer.type";

const DEFAULT_VISIBLE = 3;

// Each step's entry, named as the person did it (admin #180).
const STEP_TITLE: Record<string, string> = {
  requested: "Requested",
  accepted: "Request accepted",
  declined: "Request declined",
  dispatched: "Dispatched",
  received: "Received",
  resolved: "Shortfall settled",
  cancelled: "Cancelled",
  recalled: "Recalled",
};

function title(e: TransferActivity) {
  if (e.step && STEP_TITLE[e.step]) return STEP_TITLE[e.step];
  switch (e.kind) {
    case "created":
      return "Created";
    case "items":
      return e.itemChanges.some((c) => c.before === null)
        ? "Items set"
        : "Items edited";
    case "status":
      if (e.fromStatus === e.toStatus) return e.note ? "Note added" : "Updated";
      switch (e.toStatus) {
        case "in_transit":
          return "Marked in transit";
        case "completed":
          return "Completed";
        case "cancelled":
          return "Cancelled";
        case "pending":
          return "Moved back to pending";
        default:
          return "Status changed";
      }
    default:
      return "Updated";
  }
}

function label(c: TransferActivityItemChange) {
  // A single-variant product's variant is "Default Title": not worth showing.
  const name = [c.productName, c.variantTitle]
    .filter((p) => p && p !== "Default Title")
    .join(" · ");
  return name || c.sku || "Deleted product";
}

function lineChange(c: TransferActivityItemChange) {
  if (c.before === null) return `${label(c)} × ${c.after}`;
  if (c.before === 0) return `Added ${label(c)} × ${c.after}`;
  if (c.after === 0) return `Removed ${label(c)} (was ${c.before})`;
  return `${label(c)}: ${c.before} → ${c.after}`;
}

/**
 * The transfer's audit trail, newest first, as admin's Audit card (#158)
 * and laid out like the order's Audit Trail: what happened, who and when,
 * and for an items edit the lines that changed.
 */
export function TransferAuditList({
  activity,
  fromLocationName,
  toLocationName,
}: {
  activity: TransferActivity[];
  fromLocationName: string | null;
  toLocationName: string | null;
}) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? activity : activity.slice(0, DEFAULT_VISIBLE);
  const remaining = activity.length - DEFAULT_VISIBLE;

  return (
    <View>
      {visible.map((e, i) => {
        const units = e.itemChanges.reduce((n, c) => n + c.after, 0);
        return (
          <View
            key={e.id}
            style={[styles.event, i < visible.length - 1 && styles.eventBorder]}
          >
            <View style={styles.dot} />
            <View style={styles.eventContent}>
              <Text style={styles.eventType}>{title(e)}</Text>

              {e.kind === "created" && e.itemChanges.length > 0 && (
                <Text style={styles.detail}>
                  {e.itemChanges.length} item
                  {e.itemChanges.length !== 1 ? "s" : ""}, {units} unit
                  {units !== 1 ? "s" : ""}
                </Text>
              )}
              {e.kind === "items" &&
                e.itemChanges.map((c) => (
                  <Text key={c.productVariantId} style={styles.detail}>
                    {lineChange(c)}
                  </Text>
                ))}
              {/* Old one-step completions only: a step's own note says
                  what moved (a settle that finishes it moved nothing). */}
              {e.kind === "status" &&
                !e.step &&
                e.toStatus === "completed" &&
                e.fromStatus !== "completed" && (
                  <Text style={styles.detail}>
                    Stock moved from {fromLocationName ?? "the origin"} to{" "}
                    {toLocationName ?? "the destination"}.
                  </Text>
                )}
              {!!e.note && <Text style={styles.note}>Note: {e.note}</Text>}

              <Text style={styles.eventDate}>
                {e.by ? `${e.by} · ` : ""}
                <FormattedDateTime date={e.at} />
              </Text>
            </View>
          </View>
        );
      })}

      {remaining > 0 && (
        <Pressable onPress={() => setShowAll((v) => !v)}>
          <Text style={styles.showMore}>
            {showAll ? "Show less" : `Show ${remaining} more`}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
  detail: { fontSize: 13, color: Colors.foregroundMuted },
  note: { fontSize: 13, color: Colors.foreground },
  eventDate: { fontSize: 11, color: Colors.placeholder },
  showMore: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: "600",
    paddingVertical: 8,
    textAlign: "center",
  },
});
