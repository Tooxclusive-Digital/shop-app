export type QuoteStatus =
  | "new"
  | "in_progress"
  | "converted"
  | "archived"
  | "all";

export type QuoteItem = {
  id: string;
  quoteRequestId: string;
  productId: string | null;
  variantId: string | null;
  nameSnapshot: string;
  variantSnapshot: string | null;
  /** The variant's size, "L 200 × W 180 × H 30 cm"; null for a custom
   * line or a variant without one (admin #221). */
  dimensions?: string | null;
  attributes: Record<string, string> | null;
  imageUrl: string | null;
  quantity: number;
  /**
   * Naira, despite the column name — verified against production data, not
   * kobo. Null until the item has been quoted, which is distinct from a
   * genuine zero price.
   */
  unitPriceMinor: number | null;
  discountMinor: number | null;
  lineNote: string | null;
  taxId: string | null;
  taxName: string | null;
  taxRateBps: number;
  taxInclusive: boolean;
  taxExempt: boolean;
  taxMinor: number;
  lineNetMinor: number;
  lineTotalMinor: number;
  position: number;
  createdAt: string;
  deletedAt: string | null;
  name: string;
  isCustom?: boolean;
};

export type Quote = {
  id: string;
  companyId: string;
  storeId: string;
  quoteNumber: string | null;
  status: QuoteStatus;
  customerId: string | null;
  /** Null for a quote made without one (backend #295). */
  customerEmail: string | null;
  customerName: string;
  customerNote: string | null;
  /** Printed on the quote PDF, e.g. a deposit schedule. */
  paymentTerms?: string | null;
  /** When the quote was last emailed to the customer (admin #109). */
  sentAt?: string | null;
  meta: unknown | null;
  expiresAt: string | null;
  archivedAt: string | null;
  convertedInvoiceId: string | null;
  convertedOrderId: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  zohoEstimateId: string | null;
  zohoEstimateNumber: string | null;
  currency: string | null;
  // Zoho-style header totals — computed/stored server-side, read-only from
  // the UI. Naira, despite the "Minor" naming (see QuoteItem note above).
  subtotalMinor: number;
  discountMinor: number;
  discountPercent: string | number;
  shippingMinor: number;
  taxMinor: number;
  adjustmentMinor: number;
  totalMinor: number;
  taxInclusive: boolean;
};

export type QuoteWithItems = Quote & { items: QuoteItem[] };

export type ListQuotesParams = {
  storeId: string;
  search?: string;
  status?: QuoteStatus;
  includeArchived?: boolean;
  limit?: number;
  offset?: number;
};
