import { paymentMethodLabel } from "@/features/billing/payments/constants/payment-status";
import type { StoreCreditEntry } from "./use-store-credit";

/** What a history row says happened, with its order where it has one (as
 * the admin's Store credit history). */
export function describeEntry(
  e: Pick<
    StoreCreditEntry,
    "kind" | "orderNumber" | "paymentMethod" | "amountMinor"
  >,
) {
  const order = e.orderNumber ? `order ${e.orderNumber}` : "an order";
  switch (e.kind) {
    case "return":
      return `Return on ${order}`;
    case "dropped_item":
      return `Item dropped from ${order}`;
    case "order_reduced":
      return `${order.charAt(0).toUpperCase()}${order.slice(1)} reduced below what was paid`;
    case "overpaid":
      return `Paid more than was owed on ${order}`;
    case "money_received":
      return `Money received${e.paymentMethod ? ` by ${paymentMethodLabel(e.paymentMethod).toLowerCase()}` : ""}`;
    case "manual":
      return e.amountMinor >= 0 ? "Added by hand" : "Taken away by hand";
    case "spent":
      return `Spent on ${order}`;
    case "spend_reversed":
      return `Payment undone on ${order}`;
    case "expired":
      return "Expired";
  }
}
