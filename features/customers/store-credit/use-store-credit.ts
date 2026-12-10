import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";

/**
 * A customer's store credit (backend #231-#234, admin #184-#189): a
 * balance per customer per store, kept as a ledger of changes. It goes up
 * when the store keeps money it owes the customer (a return, an item off a
 * paid order, an overpayment, or by hand) and down when it's spent as a
 * way to pay. Amounts are in kobo.
 */
export type StoreCreditKind =
  | "return"
  | "dropped_item"
  | "order_reduced"
  | "overpaid"
  | "money_received"
  | "manual"
  | "spent"
  | "spend_reversed"
  | "expired";

export type StoreCreditEntry = {
  id: string;
  amountMinor: number;
  currency: string;
  kind: StoreCreditKind;
  orderId: string | null;
  orderNumber: string | null;
  returnId: string | null;
  paymentId: string | null;
  paymentMethod: string | null;
  note: string | null;
  createdByName: string | null;
  createdAt: string;
};

export type StoreCreditHistory = {
  balanceMinor: number;
  currency: string;
  /** Newest first. */
  entries: StoreCreditEntry[];
};

export const storeCreditKey = (customerId: string | null | undefined) => [
  "customers",
  "store-credit",
  customerId ?? null,
];

/** Credit kinds that move money paid on an order onto the customer's
 * balance, so it no longer counts toward the order. */
const MOVED_OFF_ORDER: StoreCreditKind[] = [
  "overpaid",
  "dropped_item",
  "order_reduced",
];

/**
 * What was paid on an order but has since been kept as the customer's
 * store credit (an item dropped, the order cut below what was paid, a
 * payment for too much), in kobo. Take it off the order's payments to know
 * what still counts toward it.
 */
export function keptAsCreditMinor(
  entries:
    | { kind: StoreCreditKind; orderId: string | null; amountMinor: number }[]
    | undefined,
  orderId: string,
) {
  return (entries ?? [])
    .filter((e) => e.orderId === orderId && MOVED_OFF_ORDER.includes(e.kind))
    .reduce((sum, e) => sum + e.amountMinor, 0);
}

/** A customer's store credit balance and history. Off without a customer;
 * someone who can't read customers just gets nothing (no credit shown). */
export function useStoreCredit(customerId: string | null | undefined) {
  const axios = useAxiosAuth();
  const token = useAuthStore((s) => s.session?.backendTokens?.accessToken);

  return useQuery({
    queryKey: storeCreditKey(customerId),
    enabled: !!customerId && !!token,
    retry: false,
    queryFn: async (): Promise<StoreCreditHistory> => {
      const res = await axios.get(
        `/api/admin/customers/${customerId}/store-credit`,
      );
      const data = (res.data.data ?? res.data) as StoreCreditHistory;
      return {
        ...data,
        balanceMinor: Number(data.balanceMinor ?? 0),
        entries: (data.entries ?? []).map((e) => ({
          ...e,
          amountMinor: Number(e.amountMinor ?? 0),
        })),
      };
    },
  });
}

/** How money received for credit came in. */
export type MoneyReceivedMethod =
  "bank_transfer" | "cash" | "pos" | "card_manual" | "other";

export type AdjustStoreCreditInput = {
  direction: "add" | "remove";
  /** Major units, as typed. */
  amount: number;
  reason: string;
  /** Adding only: the customer paid this and it wasn't recorded, so a
   * payment is recorded with the credit. */
  moneyReceived?: {
    method: MoneyReceivedMethod;
    reference?: string;
    /** The bank account it went into ("Received into"). */
    bankAccountId?: string;
    receivedAt?: string;
  };
};

/** Adds or takes away credit by hand (customers.credit.adjust: owners and
 * managers). */
export function useAdjustStoreCredit(customerId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: AdjustStoreCreditInput) => {
      try {
        const res = await axios.post(
          `/api/admin/customers/${customerId}/store-credit/adjust`,
          input,
        );
        return res.data.data;
      } catch (err) {
        const e = err as {
          response?: {
            data?: {
              message?: string | string[];
              error?: { message?: string | string[] };
            };
          };
        };
        const msg =
          e.response?.data?.error?.message ?? e.response?.data?.message;
        throw new Error(
          (Array.isArray(msg) ? msg[0] : msg) ?? "Couldn't change the credit.",
        );
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: storeCreditKey(customerId) });
      qc.invalidateQueries({ queryKey: ["customers"] });
      qc.invalidateQueries({ queryKey: ["billing"] });
    },
  });
}
