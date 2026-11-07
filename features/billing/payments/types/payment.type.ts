export type PaymentMethod =
  | "bank_transfer"
  | "cash"
  | "pos"
  | "card_manual"
  | "manual"
  | "gateway"
  | "other";
// Must match backend's payment_status enum exactly (schema/enum.schema.ts).
export type PaymentStatus = "pending" | "succeeded" | "reversed";

export type Payment = {
  id: string;
  companyId: string;
  orderId?: string | null;
  invoiceId?: string | null;
  method: PaymentMethod;
  status: PaymentStatus;
  currency: string;
  amountMinor: number;
  reference?: string | null;
  provider?: string | null;
  providerRef?: string | null;
  receivedAt?: string | null;
  confirmedAt?: string | null;
  createdByUserId?: string | null;
  confirmedByUserId?: string | null;
  meta?: unknown;
  createdAt: string;
  customerSnapshot?: {
    name?: string | null;
    displayName?: string | null;
    email?: string | null;
  } | null;
};

export type ListPaymentsParams = {
  invoiceId?: string;
  orderId?: string;
  limit?: number;
  offset?: number;
  storeId?: string | null;
};
