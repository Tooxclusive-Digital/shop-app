import { Colors } from "@/shared/constants/colors";

// Must match backend's payment_status enum (schema/enum.schema.ts) — was
// previously keyed on confirmed/failed/cancelled, none of which the
// backend ever sends, so every real payment fell through to the
// unstyled fallback in payment-detail-sheet.tsx.
export const PAYMENT_STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; color: string }
> = {
  succeeded: { label: "Succeeded", bg: Colors.paidBg, color: Colors.paidText },
  pending: { label: "Pending", bg: Colors.warningLight, color: Colors.warning },
  reversed: { label: "Reversed", bg: Colors.errorLight, color: Colors.error },
};

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  bank_transfer: "Bank transfer",
  cash: "Cash",
  pos: "POS machine",
  card_manual: "Card",
  manual: "Manual",
  gateway: "Online",
  other: "Other",
  store_credit: "Store credit",
  // Paid with items returned on an exchange (their credit note).
  exchange_credit: "Exchange credit",
};

/** "bank_transfer" -> "Bank transfer". Never shows the stored value. */
export function paymentMethodLabel(method?: string | null) {
  if (!method) return "—";
  if (PAYMENT_METHOD_LABEL[method]) return PAYMENT_METHOD_LABEL[method];
  const words = method.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
