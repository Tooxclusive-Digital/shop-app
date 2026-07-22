import { Colors } from "@/shared/constants/colors";

export const INVOICE_STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; color: string }
> = {
  draft: {
    label: "Draft",
    bg: "transparent",
    color: Colors.cancelledText,
  },
  issued: { label: "Issued", bg: "transparent", color: Colors.info },
  partially_paid: {
    label: "Partial",
    bg: "transparent",
    color: Colors.warning,
  },
  paid: { label: "Paid", bg: "transparent", color: Colors.paidText },
  void: { label: "Void", bg: "transparent", color: Colors.error },
  overdue: { label: "Overdue", bg: "transparent", color: Colors.error },
};
