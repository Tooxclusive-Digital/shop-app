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
  paid: { label: "Paid", bg: "transparent", color: Colors.paidText },
  fulfilled: {
    label: "Fulfilled",
    bg: "transparent",
    color: Colors.fulfilledText,
  },
  awaiting_dispatch: {
    label: "Dispatching",
    bg: "transparent",
    color: Colors.pendingText,
  },
  lay_buy: {
    label: "Lay-buy",
    bg: "transparent",
    color: Colors.pendingText,
  },
  refunded: {
    label: "Refunded",
    bg: "transparent",
    color: Colors.refundedText,
  },
  partially_refunded: {
    label: "Partially refunded",
    bg: "transparent",
    color: Colors.pendingText,
  },
  cancelled: {
    label: "Cancelled",
    bg: "transparent",
    color: Colors.error,
  },
  pending_payment: {
    label: "Awaiting payment",
    bg: "transparent",
    color: Colors.pendingText,
  },
  pending_whatsapp: {
    label: "Awaiting confirmation",
    bg: "transparent",
    color: Colors.pendingText,
  },
  draft: {
    label: "Draft",
    bg: "transparent",
    color: Colors.cancelledText,
  },
};
