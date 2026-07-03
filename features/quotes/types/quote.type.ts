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
  attributes: Record<string, string> | null;
  imageUrl: string | null;
  quantity: number;
  position: number;
  createdAt: string;
  deletedAt: string | null;
  name: string;
};

export type Quote = {
  id: string;
  companyId: string;
  storeId: string;
  quoteNumber: string | null;
  status: QuoteStatus;
  customerEmail: string;
  customerName: string;
  customerNote: string | null;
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
