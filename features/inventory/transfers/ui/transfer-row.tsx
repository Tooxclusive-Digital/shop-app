import { View, Text, Pressable, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import type { TransferListItem } from "../types/transfer.type";
import { useTransferAbilities } from "../hooks/use-transfers";
import { nextStepLabel, transferStatusLabel } from "../lib/transfer-steps";

const STATUS_COLOR: Record<string, string> = {
  requested: Colors.warning,
  pending: Colors.foregroundMuted,
  in_transit: Colors.info,
  partially_received: Colors.warning,
  completed: Colors.paidText,
  cancelled: Colors.cancelledText,
};

function StatusBadge({ status }: { status: string }) {
  return (
    <View style={styles.badge}>
      <Text
        style={[
          styles.badgeText,
          { color: STATUS_COLOR[status] ?? Colors.placeholder },
        ]}
      >
        {transferStatusLabel(status)}
      </Text>
    </View>
  );
}

type Props = {
  transfer: TransferListItem;
  onPress: () => void;
};

export function TransferRow({ transfer, onPress }: Props) {
  // The person's own step on it, if there's one to do.
  const next = nextStepLabel(useTransferAbilities(transfer));
  const date = transfer.createdAt
    ? new Date(transfer.createdAt).toLocaleDateString()
    : "—";

  const productLabels = (transfer.items ?? []).slice(0, 2).map((it) => {
    const name = it.productName ?? "Product";
    const v = it.variantTitle ? ` · ${it.variantTitle}` : "";
    return `${name}${v}`;
  });
  const remaining = (transfer.items?.length ?? 0) - productLabels.length;

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={styles.info}>
        {/* Route */}
        <View style={styles.topRow}>
          <Text style={styles.route} numberOfLines={1}>
            {transfer.fromLocationName ?? "?"} →{" "}
            {transfer.toLocationName ?? "?"}
          </Text>
          <StatusBadge status={transfer.status} />
        </View>

        {/* Meta */}
        <Text style={styles.meta}>
          {date}
          {transfer.reference ? ` · ${transfer.reference}` : ""}
          {` · ${transfer.itemsCount} item${transfer.itemsCount !== 1 ? "s" : ""}`}
          {` · Qty ${transfer.totalQuantity ?? 0}`}
        </Text>

        {/* Products */}
        {productLabels.length > 0 && (
          <Text style={styles.products} numberOfLines={1}>
            {productLabels.join(", ")}
            {remaining > 0 ? ` +${remaining} more` : ""}
          </Text>
        )}
        {next ? <Text style={styles.next}>{next}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  pressed: { backgroundColor: Colors.muted },
  info: { flex: 1, gap: 4 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  route: { flex: 1, fontSize: 14, fontWeight: "500", color: Colors.foreground },
  meta: { fontSize: 12, color: Colors.placeholder },
  products: { fontSize: 11, color: Colors.subtle, fontStyle: "italic" },
  next: { fontSize: 12, fontWeight: "600", color: Colors.primary },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "600" },
});
