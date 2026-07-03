import { Colors } from "@/shared/constants/colors";

export type OrderTab =
  | "all"
  | "draft"
  | "on_hold"
  | "paid"
  | "lay_buy"
  | "awaiting_dispatch"
  | "refunded"
  | "fulfilled"
  | "cancelled";

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "fulfilled"
  | "cancelled"
  | "draft"
  | "lay_buy"
  | "awaiting_dispatch"
  | "refunded";

export const ORDER_TAB_TO_STATUS: Record<OrderTab, OrderStatus | undefined> = {
  all: undefined,
  on_hold: "pending_payment",
  paid: "paid",
  fulfilled: "fulfilled",
  cancelled: "cancelled",
  draft: "draft",
  lay_buy: "lay_buy",
  awaiting_dispatch: "awaiting_dispatch",
  refunded: "refunded",
};

export const ORDER_STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; color: string }
> = {
  paid: { label: "Paid", bg: Colors.paidBg, color: Colors.paidText },
  fulfilled: {
    label: "Fulfilled",
    bg: Colors.fulfilledBg,
    color: Colors.fulfilledText,
  },
  awaiting_dispatch: {
    label: "Dispatching",
    bg: Colors.pendingBg,
    color: Colors.pendingText,
  },
  lay_buy: {
    label: "Lay-buy",
    bg: Colors.pendingBg,
    color: Colors.pendingText,
  },
  refunded: {
    label: "Refunded",
    bg: Colors.refundedBg,
    color: Colors.refundedText,
  },
  cancelled: {
    label: "Cancelled",
    bg: Colors.cancelledBg,
    color: Colors.cancelledText,
  },
  pending_payment: {
    label: "Pending Payment",
    bg: Colors.pendingBg,
    color: Colors.pendingText,
  },
  draft: {
    label: "Draft",
    bg: Colors.cancelledBg,
    color: Colors.cancelledText,
  },
};
