import { Colors } from "@/shared/constants/colors";

// Admin's RETURN_STATUS_LABEL / variants: requested and open both read as
// "Requested" — to the merchant they're the same thing, waiting on them.
export const RETURN_STATUS: Record<string, { label: string; color: string }> = {
  requested: { label: "Requested", color: Colors.pendingText },
  open: { label: "Requested", color: Colors.pendingText },
  closed: { label: "Processed", color: Colors.paidText },
  declined: { label: "Declined", color: Colors.refundedText },
  cancelled: { label: "Cancelled", color: Colors.cancelledText },
};

export function returnStatus(status: string) {
  return (
    RETURN_STATUS[status] ?? { label: status, color: Colors.cancelledText }
  );
}

export const isOpenReturn = (status: string) =>
  status === "requested" || status === "open";
