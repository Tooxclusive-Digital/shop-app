import { Colors } from "@/shared/constants/colors";

export const PAYMENT_STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; color: string }
> = {
  confirmed: { label: "Confirmed", bg: Colors.paidBg, color: Colors.paidText },
  pending: { label: "Pending", bg: Colors.warningLight, color: Colors.warning },
  failed: { label: "Failed", bg: Colors.errorLight, color: Colors.error },
  cancelled: {
    label: "Cancelled",
    bg: Colors.cancelledBg,
    color: Colors.cancelledText,
  },
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  bank_transfer: "Bank Transfer",
  cash: "Cash",
  card_manual: "Card",
  gateway: "Gateway",
  other: "Other",
};
