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

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  bank_transfer: "Bank Transfer",
  cash: "Cash",
  card_manual: "Card",
  gateway: "Gateway",
  other: "Other",
};
