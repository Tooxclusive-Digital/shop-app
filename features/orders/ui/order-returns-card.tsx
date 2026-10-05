import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Colors } from "@/shared/constants/colors";
import { FormattedDate } from "@/shared/utils/format-date";
import { isOpenReturn, returnStatus } from "../constants/return-status";
import type { Return } from "../types/return.type";

/**
 * This order's returns (admin's OrderReturnsCard) — hidden when there are
 * none. A requested return links to its process screen; processing has
 * real breadth (what happened to each line, what the customer gets), so
 * it's a screen, not a sheet.
 */
export function OrderReturnsCard({
  orderId,
  returns,
}: {
  orderId: string;
  returns: Return[];
}) {
  if (returns.length === 0) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Returns</Text>

      {returns.map((ret, i) => {
        const status = returnStatus(ret.status);
        const lines = ret.items?.length ?? 0;
        return (
          <View key={ret.id} style={[styles.row, i > 0 && styles.divider]}>
            <View style={styles.info}>
              <Text style={styles.meta}>
                {lines} line{lines === 1 ? "" : "s"} ·{" "}
                {ret.createdAt ? <FormattedDate date={ret.createdAt} /> : "—"}
              </Text>
              {ret.reason ? (
                <Text style={styles.reason} numberOfLines={2}>
                  {ret.reason}
                </Text>
              ) : null}
            </View>

            {/* Status beside Process: one unit — "this needs action". */}
            <View style={styles.right}>
              <Text style={[styles.status, { color: status.color }]}>
                {status.label}
              </Text>
              {isOpenReturn(ret.status) ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.processBtn,
                    pressed && styles.pressed,
                  ]}
                  onPress={() =>
                    router.push(
                      `/(screens)/orders/${orderId}/returns/${ret.id}` as any,
                    )
                  }
                >
                  <Text style={styles.processText}>Process</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    gap: 10,
  },
  title: { fontSize: 15, fontWeight: "600", color: Colors.foreground },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
    paddingTop: 10,
  },
  info: { flex: 1, gap: 3 },
  meta: { fontSize: 13, color: Colors.foreground },
  reason: { fontSize: 12, color: Colors.placeholder },
  right: { flexDirection: "row", alignItems: "center", gap: 10 },
  status: { fontSize: 12, fontWeight: "600" },
  processBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.muted,
  },
  pressed: { opacity: 0.7 },
  processText: { fontSize: 13, fontWeight: "600", color: Colors.foreground },
});
