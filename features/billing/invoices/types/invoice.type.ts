export type InvoiceStatus =
  | "draft"
  | "issued"
  | "partially_paid"
  | "paid"
  | "void"
  | "overdue";

export type Invoice = {
  id: string;
  type?: string;
  number?: string | null;
  status: InvoiceStatus;
  currency: string;
  subtotalMinor: number;
  taxMinor: number;
  totalMinor: number;
  paidMinor: number;
  balanceMinor: number;
  storeId?: string | null;
  orderId?: string | null;
  /** Their store credit can pay the invoice. */
  customerId?: string | null;
  issuedAt?: string | null;
  dueAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  meta?: any;
  customerSnapshot?: {
    name?: string;
    email?: string;
    phone?: string;
    taxId?: string;
    companyName?: string;
    address?: any;
  } | null;
};

export type InvoiceLine = {
  id: string;
  invoiceId: string;
  orderId?: string | null;
  position: number;
  description: string;
  quantity: number;
  productId?: string | null;
  variantId?: string | null;
  unitPriceMinor: number;
  discountMinor: number;
  lineNetMinor: number;
  taxMinor: number;
  lineTotalMinor: number;
  taxId?: string | null;
  taxName?: string | null;
  taxRateBps: number;
  taxInclusive: boolean;
  taxExempt: boolean;
  taxExemptReason?: string | null;
  meta?: any;
};

export type InvoiceWithLines = {
  invoice: Invoice;
  lines: InvoiceLine[];
};

export type PaymentMethod = "bank_transfer" | "cash" | "card_manual" | "other";

export type RecordInvoicePaymentInput = {
  amount: number;
  currency: string;
  method: PaymentMethod;
  reference?: string;
  meta?: any;
  evidenceDataUrl?: string;
  evidenceFileName?: string;
  evidenceNote?: string;
};
