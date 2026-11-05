import type { Order } from "../types/order.type";

export type OrderDeliveryMethod = NonNullable<Order["deliveryMethodType"]>;

/**
 * How an order reaches the customer, in words: Delivery, Pickup or In
 * store, with the delivery method or pickup location when there is one.
 * Null while nobody has decided. Same as admin's describeDelivery.
 */
export function describeDelivery(
  order: Pick<Order, "deliveryMethodType" | "shippingMethodLabel">,
): { kind: string; detail: string | null } | null {
  const label = order.shippingMethodLabel?.trim() || null;
  switch (order.deliveryMethodType) {
    case "in_store":
      return { kind: "In store", detail: null };
    case "pickup":
      // Checkout and the order page both label a pickup "Pickup - <location>".
      return {
        kind: "Pickup",
        detail: label?.replace(/^Pickup\s*-\s*/i, "") || null,
      };
    case "shipping":
      return { kind: "Delivery", detail: label };
    default:
      return null;
  }
}
