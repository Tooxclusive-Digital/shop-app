// Amounts are minor units (kobo) of their currency, as admin reads them.

/** A Paystack payout (Local tab), from GET /api/payouts. */
export type Payout = {
  id: number;
  status: string;
  currency: string;
  settlementDate: string | null;
  salesMinor: number | null;
  feesMinor: number | null;
  paidOutMinor: number | null;
  deductionsMinor: number | null;
};

export type PayoutTransaction = {
  reference: string;
  paidAt: string | null;
  channel: string | null;
  amountMinor: number | null;
  paystackFeeMinor: number | null;
  platformFeeMinor: number | null;
  merchantMinor: number | null;
  orderId: string | null;
  orderNumber: string | null;
};

/** own_keys: Enterprise on their own Paystack; not_connected: no payout account. */
export type PayoutsUnavailable = {
  available: false;
  reason: "own_keys" | "not_connected";
};

export type PayoutList =
  | PayoutsUnavailable
  | { available: true; from: string; to: string; payouts: Payout[] };

/** One Paystack payout and the payments in it, from GET /api/payouts/:id. */
export type PayoutDetail =
  | PayoutsUnavailable
  | { available: true; payout: Payout; transactions: PayoutTransaction[] };

export type PendingPayout =
  | PayoutsUnavailable
  | {
      available: true;
      currency: string;
      totalMinor: number;
      transactions: PayoutTransaction[];
    };

/** What SalesCenta owes for international sales (International tab), from GET /api/wallet. */
export type WalletBalances = {
  /** Waiting out the 14 days after the order is fulfilled. */
  heldMinor: number;
  /** In the next payout. */
  availableMinor: number;
  /** In a payout that hasn't reached the bank yet. */
  inPayoutMinor: number;
  paidMinor: number;
};

export type WalletEntry = {
  id: string;
  kind:
    | "sale"
    | "commission"
    | "refund"
    | "chargeback"
    | "chargeback_reversal"
    | "adjustment";
  /** Signed: a commission is negative. */
  amountMinor: number;
  currency: string;
  status: "held" | "available" | "paid";
  availableAt: string | null;
  createdAt: string;
  note: string | null;
  orderId: string | null;
  orderNumber: string | null;
  payoutId: string | null;
};

export type WalletPayout = {
  id: string;
  status: "pending_approval" | "processing" | "success" | "failed";
  currency: string;
  paidOutMinor: number;
  salesMinor: number;
  commissionMinor: number;
  deductionsMinor: number | null;
  itemCount: number;
  createdAt: string;
  paidAt: string | null;
  failureReason: string | null;
};

/** Where both Paystack and SalesCenta pay: the company's payout account. */
export type WalletPayoutAccount = {
  id: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  /** False when the account has no bank code, so a transfer can't reach it. */
  canReceivePayouts: boolean;
};

export type WalletOverview = {
  from: string;
  to: string;
  currency: string;
  balances: WalletBalances;
  entries: WalletEntry[];
  payouts: WalletPayout[];
  payoutAccount: WalletPayoutAccount | null;
};
