import { Colors } from "@/shared/constants/colors";
import type { WalletEntry } from "../types/wallet.type";

export type SaleStatus = "held" | "available" | "in_payout" | "paid";

// Same labels as admin's International tab.
export const SALE_STATUS: Record<SaleStatus, { label: string; color: string }> =
  {
    held: { label: "Held", color: Colors.cancelledText },
    available: { label: "Next payout", color: Colors.pendingText },
    in_payout: { label: "In a payout", color: Colors.fulfilledText },
    paid: { label: "Paid", color: Colors.paidText },
  };

const KIND_LABEL: Record<string, string> = {
  refund: "Refund",
  chargeback: "Chargeback",
  chargeback_reversal: "Chargeback won",
  adjustment: "Adjustment",
};

export type SaleRow = {
  id: string;
  createdAt: string;
  title: string;
  kind: WalletEntry["kind"];
  orderId: string | null;
  payoutId: string | null;
  /** When it left the hold (status available or later). */
  availableAt: string | null;
  note: string | null;
  saleMinor: number;
  commissionMinor: number;
  netMinor: number;
  status: SaleStatus;
  currency: string;
};

function rowStatus(e: WalletEntry): SaleStatus {
  if (e.status === "available") return e.payoutId ? "in_payout" : "available";
  return e.status;
}

// Pairs each sale with its commission (same order and payout state);
// anything else (a refund, an adjustment) is a line of its own. As admin.
export function toRows(entries: WalletEntry[]): SaleRow[] {
  const commissions = entries.filter((e) => e.kind === "commission");
  const rows: SaleRow[] = [];
  for (const e of entries) {
    if (e.kind === "commission") continue;
    const commission =
      e.kind === "sale"
        ? commissions.find(
            (c) => c.orderId === e.orderId && c.payoutId === e.payoutId,
          )
        : undefined;
    const commissionMinor = commission ? -commission.amountMinor : 0;
    rows.push({
      id: e.id,
      createdAt: e.createdAt,
      title: e.orderNumber
        ? `Order #${e.orderNumber}`
        : e.kind === "sale"
          ? "Sale"
          : (KIND_LABEL[e.kind] ?? e.kind),
      kind: e.kind,
      orderId: e.orderId,
      payoutId: e.payoutId,
      availableAt: e.availableAt,
      note: e.note,
      saleMinor: e.amountMinor,
      commissionMinor,
      netMinor: e.amountMinor - commissionMinor,
      status: rowStatus(e),
      currency: e.currency,
    });
  }
  return rows;
}
