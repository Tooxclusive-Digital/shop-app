import { Colors } from "@/shared/constants/colors";

export const INVOICE_STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; color: string }
> = {
  draft: {
    label: "Draft",
    bg: Colors.cancelledBg,
    color: Colors.cancelledText,
  },
  issued: { label: "Issued", bg: Colors.infoLight, color: Colors.info },
  partially_paid: {
    label: "Partial",
    bg: Colors.warningLight,
    color: Colors.warning,
  },
  paid: { label: "Paid", bg: Colors.paidBg, color: Colors.paidText },
  void: { label: "Void", bg: Colors.errorLight, color: Colors.error },
  overdue: { label: "Overdue", bg: Colors.errorLight, color: Colors.error },
};
