import { useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  orderEditError,
  paidEditQuery,
  type PaidEditFlags,
} from "../lib/paid-order-edits";

export type UpdateOrderCustomerShippingInput = {
  orderId: string;
  customerId?: string;
  shippingAddressId?: string;
  billingAddressId?: string | null;
  shippingRateId?: string | null;
};

export function useUpdateOrderCustomerShipping() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateOrderCustomerShippingInput) => {
      const { orderId, ...body } = payload;
      const res = await axios.patch(
        `/api/orders/${orderId}/customer-shipping`,
        body,
      );
      return res.data.data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
    },
  });
}

export type SetOrderDeliveryInput = {
  orderId: string;
  type: "shipping" | "pickup" | "in_store";
  /** Delivery only, e.g. "GIG Logistics". */
  methodLabel?: string | null;
  /** Pickup only. */
  pickupLocationId?: string | null;
  /** Delivery only, and only while the order's totals can change. */
  fee?: number;
} & PaidEditFlags;

/** How the order reaches the customer (admin #146, backend PATCH :id/delivery). */
export function useSetOrderDelivery() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderId,
      keepExtraAsCredit,
      acceptOwing,
      ...body
    }: SetOrderDeliveryInput) => {
      try {
        const res = await axios.patch(
          `/api/orders/${orderId}/delivery${paidEditQuery({ keepExtraAsCredit, acceptOwing })}`,
          body,
        );
        return res.data.data;
      } catch (err) {
        // A paid order's fee change asks first (admin #277).
        throw orderEditError(err);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
      qc.invalidateQueries({ queryKey: ["customers", "store-credit"] });
    },
  });
}

/**
 * The sales channel of a hand-entered order (admin #224). Website orders,
 * WhatsApp checkouts and till sales keep theirs: the backend refuses them.
 */
export function useSetOrderChannel() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderId,
      channel,
    }: {
      orderId: string;
      channel: string;
    }) => {
      try {
        const res = await axios.patch(`/api/orders/${orderId}/channel`, {
          channel,
        });
        return res.data.data;
      } catch (err) {
        throw orderEditError(err);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
    },
  });
}
