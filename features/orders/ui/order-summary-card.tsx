import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { Colors } from "@/shared/constants/colors";
import type { OrderWithItems } from "../types/order.type";
import { FormattedDate } from "@/shared/utils/format-date";
import { ORDER_STATUS_CONFIG } from "../constants/order-tabs";
import { SummaryHero } from "@/shared/ui/summary-hero";
import { describeDelivery } from "../lib/order-delivery";

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cfg = ORDER_STATUS_CONFIG[status] ?? {
    label: status,
    bg: "transparent",
    color: Colors.cancelledText,
  };
  return (
    <View style={[badgeStyles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[badgeStyles.badgeText, { color: cfg.color }]}>
        {cfg.label}
      </Text>
    </View>
  );
}

const badgeStyles = StyleSheet.create({
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: "600" },
});

export function OrderSummaryCard({
  order,
  canEditOrigin = false,
  onEditOrigin,
  canEditDelivery = false,
  onEditDelivery,
  beforeDetails,
  paid,
  refunded,
}: {
  order: OrderWithItems;
  canEditOrigin?: boolean;
  onEditOrigin?: () => void;
  canEditDelivery?: boolean;
  onEditDelivery?: () => void;
  /** Shown between the total and the Order Summary card: the customer. */
  beforeDetails?: React.ReactNode;
  /** Sum of succeeded payments against this order, in major units — see
   * order-detail-screen.tsx. Omitted rows entirely when undefined or 0,
   * matching admin's order-payments-card.tsx (nothing to show for an
   * order with no recorded payments yet). */
  paid?: number;
  /** Sum of the order's refund records, in major units. order.total never
   * changes on a refund, so this is the only place it shows — as admin's
   * Refunded / Net rows. Hidden when nothing's been refunded. */
  refunded?: number;
}) {
  const { money } = useFormatMoney();
  const delivery = describeDelivery(order);
  const metaItems: { label: string; value: React.ReactNode }[] = [
    { label: "Channel", value: order.channel ?? "—" },
  ];
  metaItems.push({
    label: "Created",
    value: order.createdAt ? <FormattedDate date={order.createdAt} /> : "—",
  });

  const total = Number(order.total ?? 0);
  const paidSoFar = paid ?? 0;
  const statusLabel = ORDER_STATUS_CONFIG[order.status]?.label ?? order.status;

  return (
    <View style={styles.stack}>
      {/* The order's money at a glance (the Wallet's card): the total
          large, what's been paid and what's still owed in the band. The
          card below keeps the details and how the total was reached. */}
      <SummaryHero
        style={styles.hero}
        lead={{
          label: "Order total",
          value: money(total, order.currency),
          note:
            refunded && refunded > 0
              ? `${statusLabel} · Net ${money(total - refunded, order.currency)} after refunds`
              : statusLabel,
        }}
        stats={[
          { label: "Paid", value: money(paidSoFar, order.currency) },
          {
            label: "Outstanding",
            value: money(Math.max(total - paidSoFar, 0), order.currency),
          },
          ...(refunded && refunded > 0
            ? [{ label: "Refunded", value: money(refunded, order.currency) }]
            : []),
        ]}
      />

      {beforeDetails}

      <View style={styles.card}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Order Summary</Text>
          <StatusBadge status={order.status} />
        </View>

        <View style={styles.metaGrid}>
          {metaItems.map((m) => (
            <View key={m.label} style={styles.metaItem}>
              <Text style={styles.metaLabel}>{m.label}</Text>
              <Text style={styles.metaValue}>{m.value}</Text>
            </View>
          ))}

          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Delivery</Text>
            <View style={styles.metaValueRow}>
              <Text style={styles.metaValue}>
                {delivery
                  ? delivery.detail
                    ? `${delivery.kind} · ${delivery.detail}`
                    : delivery.kind
                  : "Not set"}
              </Text>
              {canEditDelivery && (
                <Pressable
                  onPress={onEditDelivery}
                  hitSlop={8}
                  accessibilityLabel="Edit delivery"
                >
                  <Feather
                    name="edit-2"
                    size={13}
                    color={Colors.foregroundMuted}
                  />
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Fulfillment location</Text>
            <View style={styles.metaValueRow}>
              <Text style={styles.metaValue}>
                {order.originLocationName ?? "—"}
              </Text>
              {canEditOrigin && (
                <Pressable onPress={onEditOrigin} hitSlop={8}>
                  <Feather
                    name="edit-2"
                    size={13}
                    color={Colors.foregroundMuted}
                  />
                </Pressable>
              )}
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        <SummaryRow
          label="Subtotal"
          value={money(Number(order.subtotal ?? 0), order.currency)}
        />
        <SummaryRow
          label="Shipping"
          value={money(Number(order.shippingTotal ?? 0), order.currency)}
        />
        <SummaryRow
          label="Tax"
          value={money(Number(order.taxTotal ?? 0), order.currency)}
        />
        <SummaryRow
          label="Discount"
          value={money(Number(order.discountTotal ?? 0), order.currency)}
        />

        <View style={styles.divider} />

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>
            {money(Number(order.total ?? 0), order.currency)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  // The screen already pads 16 a side.
  hero: { marginHorizontal: 0 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e2ef",
    padding: 16,
    gap: 10,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { fontSize: 15, fontWeight: "600", color: "#1a1a2e" },
  metaGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metaItem: { width: "47%" },
  metaLabel: { fontSize: 11, color: "#8888a0", marginBottom: 2 },
  metaValue: { fontSize: 13, fontWeight: "500", color: "#1a1a2e" },
  metaValueRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  divider: { height: 1, backgroundColor: "#f4f4f8", marginVertical: 4 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
  },
  label: { fontSize: 13, color: "#8888a0" },
  value: { fontSize: 13, fontWeight: "500", color: "#1a1a2e" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: { fontSize: 14, fontWeight: "600", color: "#1a1a2e" },
  totalValue: { fontSize: 18, fontWeight: "600", color: "#1a1a2e" },
});
