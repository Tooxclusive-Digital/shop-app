import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type {
  ProcessReturnInput,
  Refund,
  RequestReturnInput,
  Return,
} from "../types/return.type";

// Admin's use-returns.ts, on the same endpoints and query keys.

function errorMessage(err: any): string {
  return (
    err?.response?.data?.error?.message ??
    err?.response?.data?.message ??
    err?.message
  );
}

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

/** This order's returns. Pass no id to skip (no permission). */
export function useGetReturns(orderId?: string) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  return useQuery({
    queryKey: ["orders", orderId, "returns"],
    enabled: enabled && !!orderId,
    queryFn: async () => {
      const res = await axios.get(`/api/orders/${orderId}/returns`);
      return (res.data.data ?? []) as Return[];
    },
  });
}

export function useGetReturn(returnId?: string) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  return useQuery({
    queryKey: ["returns", returnId],
    enabled: enabled && !!returnId,
    queryFn: async () => {
      const res = await axios.get(`/api/orders/returns/${returnId}`);
      return res.data.data as Return;
    },
  });
}

/** Refund records for an order — order.total never changes on a refund. */
export function useGetOrderRefunds(orderId?: string) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  return useQuery({
    queryKey: ["orders", orderId, "refunds"],
    enabled: enabled && !!orderId,
    queryFn: async () => {
      const res = await axios.get(`/api/orders/${orderId}/refunds`);
      return (res.data.data ?? []) as Refund[];
    },
  });
}

/** Step 1: log which lines are coming back, as a 'requested' return. */
export function useRequestReturn() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      input,
    }: {
      orderId: string;
      input: RequestReturnInput;
    }) => {
      try {
        const res = await axios.post(`/api/orders/${orderId}/returns`, input);
        return res.data.data as { return: Return };
      } catch (err) {
        throw new Error(errorMessage(err));
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId, "returns"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

/** Step 2: what happened to each line, and what the customer gets. */
export function useProcessReturn() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      returnId,
      input,
    }: {
      returnId: string;
      // For cache invalidation only; the endpoint is keyed by returnId.
      orderId: string;
      input: ProcessReturnInput;
    }) => {
      try {
        const res = await axios.post(
          `/api/orders/returns/${returnId}/process`,
          input,
        );
        return res.data.data as {
          return: Return;
          refund: { refund: Refund } | null;
          exchangeOrder: { id: string; orderNumber: string } | null;
        };
      } catch (err) {
        throw new Error(errorMessage(err));
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId, "returns"] });
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId, "refunds"] });
      qc.invalidateQueries({ queryKey: ["returns", vars.returnId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}
