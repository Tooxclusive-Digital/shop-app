import {
  useMutation,
  useQuery,
  useInfiniteQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  orderEditError,
  paidEditQuery,
  type PaidEditFlags,
} from "../lib/paid-order-edits";
import type {
  ListOrdersParams,
  Order,
  OrderWithItems,
} from "../types/order.type";

/** A customer's store credit: an edit or payment can change it. */
const STORE_CREDIT_KEY = ["customers", "store-credit"];

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

const ORDERS_PAGE_SIZE = 50;

/**
 * Server-paged order list: 50 rows per page (already sorted newest-first
 * by the backend), with the next page fetched on scroll — instead of one
 * 500-row fetch.
 */
export function useInfiniteOrders(
  params: Omit<ListOrdersParams, "limit" | "offset">,
) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useInfiniteQuery({
    queryKey: ["orders", "infinite", params],
    enabled: enabled && Boolean(params.storeId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const res = await axios.get("/api/orders", {
        params: { ...params, limit: ORDERS_PAGE_SIZE, offset: pageParam },
      });
      return res.data.data as {
        rows: Order[];
        count: number;
        limit: number;
        offset: number;
      };
    },
    getNextPageParam: (lastPage) => {
      const nextOffset = lastPage.offset + ORDERS_PAGE_SIZE;
      return nextOffset < lastPage.count ? nextOffset : undefined;
    },
  });
}

export function useGetOrder(id?: string) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["orders", id],
    enabled: enabled && !!id,
    queryFn: async (): Promise<OrderWithItems> => {
      const res = await axios.get(`/api/orders/${id}`);
      return res.data.data;
    },
  });
}

/** Whether an Enterprise order can skip the warehouse (admin #151). */
export type FulfilmentOptions = {
  usesDispatch: boolean;
  directAllowed: boolean;
  stockAtOrigin: boolean | null;
  reason: string | null;
};

export function useFulfilmentOptions(id: string | undefined, enabled: boolean) {
  const axios = useAxiosAuth();
  const authed = useEnabled();
  return useQuery({
    queryKey: ["orders", id, "fulfilment-options"],
    enabled: enabled && authed && !!id,
    queryFn: async (): Promise<FulfilmentOptions> => {
      const res = await axios.get(`/api/orders/${id}/fulfilment-options`);
      return res.data.data ?? res.data;
    },
  });
}

export type HoldStockResult = {
  held: boolean;
  shortfalls: { variantId: string; quantity: number; name: string | null }[];
};

/** Holds a Payment First order's stock at its location (admin #165). */
export function useHoldOrderStock() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<HoldStockResult> => {
      const res = await axios.post(`/api/orders/${id}/hold-stock`);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["inventory"] });
    },
  });
}

/** Lets go of a Payment First order's held stock. */
export function useReleaseOrderStock() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await axios.post(`/api/orders/${id}/release-stock`);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["inventory"] });
    },
  });
}

export function usePayOrder() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await axios.post(`/api/orders/${id}/pay`);
      return res.data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });
}

export function useFulfillOrder() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      try {
        const res = await axios.post(`/api/orders/${id}/fulfill`);
        return res.data.data;
      } catch (err: any) {
        throw new Error(
          err.response?.data?.error?.message ??
            err.response?.data?.message ??
            err.message,
        );
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });
}

export function useConvertToLayBuy() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) =>
      axios.patch(`/api/orders/${orderId}/lay-buy`).then((r) => r.data),
    onSuccess: (_, orderId) => {
      qc.invalidateQueries({ queryKey: ["orders", orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useRequestDispatch() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      storeId,
      note,
    }: {
      id: string;
      storeId: string;
      note?: string;
    }) => {
      try {
        const res = await axios.post(`/api/orders/${id}/request-dispatch`, {
          storeId,
          note,
        });
        return res.data.data;
      } catch (err: any) {
        throw new Error(err.response?.data?.error?.message ?? err.message);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });
}

export function useConfirmDispatch() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      storeId,
      note,
    }: {
      id: string;
      storeId: string;
      note?: string;
    }) => {
      try {
        const res = await axios.post(`/api/orders/${id}/confirm-dispatch`, {
          storeId,
          note,
        });
        return res.data.data;
      } catch (err: any) {
        throw new Error(err.response?.data?.error?.message ?? err.message);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });
}

export function useCancelDispatch() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, note }: { id: string; note?: string }) => {
      try {
        const res = await axios.post(`/api/orders/${id}/cancel-dispatch`, {
          note,
        });
        return res.data.data;
      } catch (err: any) {
        throw new Error(err.response?.data?.error?.message ?? err.message);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });
}

export function useCancelOrderWithRefund() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      forceRefund,
      refundNote,
    }: {
      orderId: string;
      forceRefund?: boolean;
      refundNote?: string;
    }) => {
      try {
        const res = await axios.post(`/api/orders/${orderId}/cancel`, {
          forceRefund,
          refundNote,
        });
        return res.data.data;
      } catch (err: any) {
        throw new Error(err.response?.data?.error?.message ?? err.message);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });
}

// Whole-order refund of a fulfilled order (admin's useRefundFulfilledOrder):
// tags it refunded and returns everything to inventory. Moves no money.
export function useRefundFulfilledOrder() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      note,
    }: {
      orderId: string;
      note?: string;
    }) => {
      try {
        const res = await axios.post(`/api/orders/${orderId}/refund`, { note });
        return res.data.data;
      } catch (err: any) {
        throw new Error(err.response?.data?.error?.message ?? err.message);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });
}

export function useDeleteManualOrder() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (orderId: string) => {
      try {
        const res = await axios.delete(`/api/orders/manual/${orderId}`);
        return res.data.data;
      } catch (err: any) {
        throw new Error(err.response?.data?.error?.message ?? err.message);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });
}

export function useApplyDiscount() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      type,
      value,
      ...flags
    }: {
      orderId: string;
      type: "flat" | "percent";
      value: number;
    } & PaidEditFlags) => {
      try {
        const res = await axios.post(
          `/api/orders/${orderId}/discount${paidEditQuery(flags)}`,
          { type, value },
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: STORE_CREDIT_KEY });
    },
  });
}

export function useRemoveDiscount() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    // Removing a discount raises the total, so on a paid order it asks
    // to leave the order owing (admin #277).
    mutationFn: async ({
      orderId,
      ...flags
    }: { orderId: string } & PaidEditFlags) => {
      try {
        const res = await axios.delete(
          `/api/orders/${orderId}/discount${paidEditQuery(flags)}`,
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_, { orderId }) => {
      qc.invalidateQueries({ queryKey: ["orders", orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: STORE_CREDIT_KEY });
    },
  });
}

export function useUpdateOrderItem() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      itemId,
      quantity,
      unitPrice,
      ...flags
    }: {
      orderId: string;
      itemId: string;
      quantity?: number;
      unitPrice?: number;
    } & PaidEditFlags) => {
      try {
        const res = await axios.patch(
          `/api/orders/${orderId}/items/${itemId}${paidEditQuery(flags)}`,
          { quantity, unitPrice },
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: STORE_CREDIT_KEY });
    },
  });
}

export function useRemoveOrderItem() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      itemId,
      keepExtraAsCredit,
    }: {
      orderId: string;
      itemId: string;
    } & Pick<PaidEditFlags, "keepExtraAsCredit">) => {
      try {
        const res = await axios.delete(
          `/api/orders/${orderId}/items/${itemId}${paidEditQuery({ keepExtraAsCredit })}`,
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: STORE_CREDIT_KEY });
    },
  });
}

export function useAddOrderItem() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      variantId,
      quantity,
      acceptOwing,
    }: {
      orderId: string;
      variantId: string;
      quantity: number;
      /** On a paid order: go back to awaiting payment for what this adds. */
      acceptOwing?: boolean;
    }) => {
      try {
        const res = await axios.post(
          `/api/orders/manual/items${paidEditQuery({ acceptOwing })}`,
          { orderId, variantId, quantity },
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useAddOrderCustomItem() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      name,
      unitPrice,
      quantity,
      note,
      acceptOwing,
    }: {
      orderId: string;
      name: string;
      unitPrice: number;
      quantity?: number;
      note?: string | null;
      /** On a paid order: go back to awaiting payment for what this adds. */
      acceptOwing?: boolean;
    }) => {
      try {
        const res = await axios.post(
          `/api/orders/${orderId}/custom-items${paidEditQuery({ acceptOwing })}`,
          { name, unitPrice, quantity, note },
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useUpdateOrderCustomItem() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      itemId,
      name,
      unitPrice,
      quantity,
      note,
      ...flags
    }: {
      orderId: string;
      itemId: string;
      name?: string;
      unitPrice?: number;
      quantity?: number;
      note?: string | null;
    } & PaidEditFlags) => {
      try {
        const res = await axios.patch(
          `/api/orders/${orderId}/custom-items/${itemId}${paidEditQuery(flags)}`,
          { name, unitPrice, quantity, note },
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: STORE_CREDIT_KEY });
    },
  });
}

export function useRemoveOrderCustomItem() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      itemId,
      keepExtraAsCredit,
    }: {
      orderId: string;
      itemId: string;
    } & Pick<PaidEditFlags, "keepExtraAsCredit">) => {
      try {
        const res = await axios.delete(
          `/api/orders/${orderId}/custom-items/${itemId}${paidEditQuery({ keepExtraAsCredit })}`,
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: STORE_CREDIT_KEY });
    },
  });
}

/** How a payment was made, as Record Payment takes it. Store credit only
 * when the customer has some. */
export type OrderPaymentMethod =
  | "bank_transfer"
  | "cash"
  /** Card taken on the store's POS machine (admin #249). */
  | "pos"
  | "card_manual"
  | "other"
  | "store_credit";

export function useRecordOrderPayment() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      orderId: string;
      amount: number;
      method: OrderPaymentMethod;
      reference?: string;
      note?: string;
      /** Keep anything paid beyond what's owed as the customer's store
       * credit; the payment is recorded at the full amount. */
      creditExtra?: boolean;
      /** The bank account the money went into ("Received into"). */
      bankAccountId?: string | null;
    }) => {
      try {
        const res = await axios.post(
          `/api/orders/${vars.orderId}/record-payment`,
          {
            amount: vars.amount,
            method: vars.method,
            reference: vars.reference,
            note: vars.note,
            creditExtra: vars.creditExtra,
            bankAccountId: vars.bankAccountId ?? undefined,
          },
        );
        return res.data.data;
      } catch (err: any) {
        throw new Error(err.response?.data?.error?.message ?? err.message);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: STORE_CREDIT_KEY });
      qc.invalidateQueries({ queryKey: ["billing", "payments"] });
    },
  });
}

export function useUpdateOrderOriginLocation() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      locationId,
    }: {
      orderId: string;
      locationId: string;
    }) => {
      try {
        const res = await axios.patch(
          `/api/orders/${orderId}/origin-location`,
          { locationId },
        );
        return res.data.data;
      } catch (err: any) {
        throw new Error(err.response?.data?.error?.message ?? err.message);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useUpdateShippingFee() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      amount,
      ...flags
    }: {
      orderId: string;
      amount: number;
    } & PaidEditFlags) => {
      try {
        const res = await axios.patch(
          `/api/orders/${orderId}/shipping-fee${paidEditQuery(flags)}`,
          { amount },
        );
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: STORE_CREDIT_KEY });
    },
  });
}

