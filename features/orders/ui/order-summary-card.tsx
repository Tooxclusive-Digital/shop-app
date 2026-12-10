import { View, StyleSheet } from "react-native";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import type { OrderWithItems } from "../types/order.type";
import { format } from "date-fns";
import { ORDER_STATUS_CONFIG } from "../constants/order-tabs";
import { SummaryHero } from "@/shared/ui/summary-hero";
import { SectionHeading } from "@/shared/ui/section-heading";
import { KeyValueRow } from "@/shared/ui/key-value-row";
import { describeDelivery } from "../lib/order-delivery";
import { CHANNEL_OPTIONS } from "../config/channel-options";

/**
 * The order's money at a glance, on the blue card (one of the two places
 * it stays): the total large, its status under it, what's been paid and
 * what's still owed in the band.
 */
export function OrderSummaryCard({
  order,
  paid,
  keptAsCredit,
  refunded,
  delivered = false,
}: {
  order: OrderWithItems;
  /** Sum of succeeded payments, in major units. Defaults to 0 (an
   * order with no recorded payments yet). */
  paid?: number;
  /** Of what's been paid, the part since kept as the customer's store
   * credit (an item dropped, a payment for too much), in major units. It
   * no longer counts toward the order, so Paid leaves it out and the line
   * under the total says so. */
  keptAsCredit?: number;
  /** Sum of the order's refund records, in major units. order.total never
   * changes on a refund, so this is the only place it shows — as admin's
   * Refunded / Net rows. Hidden when nothing's been refunded. */
  refunded?: number;
  /** Fulfilled and handed over: "Fulfilled · Delivered" (admin #272). */
  delivered?: boolean;
}) {
  const { money } = useFormatMoney();
  const total = Number(order.total ?? 0);
  const kept = keptAsCredit ?? 0;
  // What counts toward the order: its payments, less what's been kept as
  // store credit (the admin lists both on its Payments card).
  const paidSoFar = (paid ?? 0) - kept;
  const statusLabel = ORDER_STATUS_CONFIG[order.status]?.label ?? order.status;

  return (
    <SummaryHero
      style={styles.hero}
      lead={{
        label: "Order total",
        value: money(total, order.currency),
        note: [
          delivered ? `${statusLabel} · Delivered` : statusLabel,
          kept > 0
            ? `${money(kept, order.currency)} kept as store credit`
            : null,
          refunded && refunded > 0
            ? `Net ${money(total - refunded, order.currency)} after refunds`
            : null,
        ]
          .filter(Boolean)
          .join(" · "),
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
  );
}

/** How the total was reached, under the items. Discount only when there
 * is one. */
export function OrderTotals({ order }: { order: OrderWithItems }) {
  const { money } = useFormatMoney();
  const discount = Number(order.discountTotal ?? 0);
  return (
    <View>
      <KeyValueRow
        label="Subtotal"
        value={money(Number(order.subtotal ?? 0), order.currency)}
      />
      {discount > 0 && (
        <KeyValueRow
          label="Discount"
          value={`−${money(discount, order.currency)}`}
        />
      )}
      <KeyValueRow
        label="Shipping"
        value={money(Number(order.shippingTotal ?? 0), order.currency)}
      />
      <KeyValueRow
        label="Tax"
        value={money(Number(order.taxTotal ?? 0), order.currency)}
      />
      <KeyValueRow
        label="Total"
        value={money(Number(order.total ?? 0), order.currency)}
        strong
        last
      />
    </View>
  );
}

/** "Online store", "POS", the name New order showed for it ("manual" is
 * Walk-in there), else the channel's own name, capitalised. */
export function channelLabel(channel?: string | null) {
  if (!channel) return "—";
  if (channel === "online") return "Online store";
  if (channel === "pos") return "POS";
  const picked = CHANNEL_OPTIONS.find((o) => o.value === channel);
  if (picked) return picked.label;
  return channel.charAt(0).toUpperCase() + channel.slice(1).replace(/_/g, " ");
}

/**
 * The order's details as rows; the ones that can change open their sheet
 * when tapped (was pencil icons in a grid). The fulfilment location is
 * left out for an order of bookings only, which takes no stock.
 */
export function OrderDetails({
  order,
  showLocation = true,
  canEditDelivery = false,
  onEditDelivery,
  canEditOrigin = false,
  onEditOrigin,
  canEditChannel = false,
  onEditChannel,
}: {
  order: OrderWithItems;
  showLocation?: boolean;
  canEditDelivery?: boolean;
  onEditDelivery?: () => void;
  canEditOrigin?: boolean;
  onEditOrigin?: () => void;
  /** A hand-entered order's channel can be put right (admin #224). */
  canEditChannel?: boolean;
  onEditChannel?: () => void;
}) {
  const delivery = describeDelivery(order);
  return (
    <View style={styles.section}>
      <SectionHeading title="Details" />
      <View>
        <KeyValueRow
          label="Delivery"
          value={
            delivery
              ? delivery.detail
                ? `${delivery.kind} · ${delivery.detail}`
                : delivery.kind
              : "Not set"
          }
          onPress={canEditDelivery ? onEditDelivery : undefined}
        />
        {showLocation && (
          <KeyValueRow
            label="Fulfilment location"
            value={order.originLocationName ?? "—"}
            onPress={canEditOrigin ? onEditOrigin : undefined}
            accessibilityLabel="Change fulfilment location"
          />
        )}
        <KeyValueRow
          label="Channel"
          value={channelLabel(order.channel)}
          onPress={canEditChannel ? onEditChannel : undefined}
          accessibilityLabel="Change sales channel"
        />
        <KeyValueRow
          label="Created"
          value={
            order.createdAt
              ? format(new Date(order.createdAt), "d MMM yyyy, HH:mm")
              : "—"
          }
          last
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // The screen already pads 16 a side.
  hero: { marginHorizontal: 0 },
  section: { gap: 4 },
});
