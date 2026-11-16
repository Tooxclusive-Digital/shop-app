// Mirrors admin's return.type.ts, which mirrors the backend's Return /
// ReturnItem / ExchangeItem / Refund shapes (returns.service.ts,
// refunds.service.ts; docs/pos-gaps/refund-plan.md).

export type ReturnStatus =
  "requested" | "open" | "closed" | "declined" | "cancelled";

export type ReturnItemDisposition =
  "restocked" | "missing" | "discarded" | "other";

/** What the customer gets for a returned line. Store credit keeps its
 * value on their balance to spend next time; no money goes out. */
export type ReturnItemResolution =
  "refund" | "store_credit" | "exchange" | "none";

export type ReturnItem = {
  id: string;
  returnId: string;
  orderItemId: string;
  quantity: number;
  reason: string | null;
  disposition: ReturnItemDisposition | null;
  restockLocationId: string | null;
  resolution: ReturnItemResolution | null;
  refundAmountMinor: number | null;
  createdAt: string;
};

export type Return = {
  id: string;
  companyId: string;
  storeId: string;
  orderId: string;
  status: ReturnStatus;
  requestedByUserId: string | null;
  reason: string | null;
  note: string | null;
  processedByUserId: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: ReturnItem[];
};

export type RequestReturnInput = {
  items: { orderItemId: string; quantity: number; reason?: string }[];
  reason?: string;
  note?: string;
};

export type ProcessReturnLineInput = {
  returnItemId: string;
  disposition: ReturnItemDisposition;
  restockLocationId?: string;
  resolution: ReturnItemResolution;
  exchange?: { variantId: string; quantity: number };
};

export type ProcessReturnInput = { items: ProcessReturnLineInput[] };

// A refund can also stand alone (no return involved) — see RefundsService.
export type RefundLine = {
  id: string;
  refundId: string;
  orderItemId: string;
  quantity: number;
  amountMinor: number;
  createdAt: string;
};

export type Refund = {
  id: string;
  orderId: string;
  paymentId: string | null;
  reason: string;
  note: string | null;
  /** Minor units (kobo). */
  amountMinor: number;
  restockLocationId: string | null;
  createdAt: string;
  items: RefundLine[];
};
