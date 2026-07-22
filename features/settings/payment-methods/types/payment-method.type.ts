export enum PaymentMethodType {
  gateway = "gateway",
  bank_transfer = "bank_transfer",
  cash = "cash",
  other = "other",
  pos = "pos",
  whatsapp = "whatsapp",
}

export enum PaymentProvider {
  paystack = "paystack",
  stripe = "stripe",
  fincra = "fincra",
}

export type PaymentMethodStatus =
  | "disconnected"
  | "connected"
  | string;

export type StorePaymentMethodRow = {
  id: string;
  companyId: string;
  storeId: string;
  method: string;
  provider: string | null;
  isEnabled: boolean;
  config: Record<string, any> | null;
  status: PaymentMethodStatus;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
};
