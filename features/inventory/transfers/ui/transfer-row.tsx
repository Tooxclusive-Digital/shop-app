import { View, Text, Pressable, StyleSheet } from "react-native";
import { Colors } from "@/shared/constants/colors";
import type { TransferListItem } from "../types/transfer.type";

const STATUS_CONFIG = {
  pending: { label: "Pending", bg: Colors.warningLight, color: Colors.warning },
  in_transit: { label: "In Transit", bg: Colors.infoLight, color: Colors.info },
  completed: { label: "Completed", bg: Colors.paidBg, color: Colors.paidText },
  cancelled: {
    label: "Cancelled",
    bg: Colors.cancelledBg,
    color: Colors.cancelledText,
  },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] ?? {
    label: status,
    bg: Colors.muted,
    color: Colors.placeholder,
  };
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

type Props = {
  transfer: TransferListItem;
  onPress: () => void;
  onUpdateStatus: () => void;
};

export function TransferRow({ transfer, onPress, onUpdateStatus }: Props) {
  const date = transfer.createdAt
    ? new Date(transfer.createdAt).toLocaleDateString()
    : "—";

  const productLabels = (transfer.items ?? []).slice(0, 2).map((it) => {
    const name = it.productName ?? "Product";
    const v = it.variantTitle ? ` · ${it.variantTitle}` : "";
    return `${name}${v}`;
  });
  const remaining = (transfer.items?.length ?? 0) - productLabels.length;

  const isTerminal =
    transfer.status === "completed" || transfer.status === "cancelled";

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

        {/* Update status button */}
        {!isTerminal && (
          <Pressable
            style={styles.updateBtn}
            onPress={(e) => {
              e.stopPropagation?.();
              onUpdateStatus();
            }}
          >
            <Text style={styles.updateBtnText}>Update Status</Text>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: Colors.card,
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
  route: { flex: 1, fontSize: 14, fontWeight: "600", color: Colors.foreground },
  meta: { fontSize: 12, color: Colors.placeholder },
  products: { fontSize: 11, color: Colors.subtle, fontStyle: "italic" },
  updateBtn: {
    alignSelf: "flex-start",
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: Colors.primaryLight,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  updateBtnText: { fontSize: 12, fontWeight: "600", color: Colors.primary },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "600" },
});
