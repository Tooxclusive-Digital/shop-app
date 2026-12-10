import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";

/**
 * Whether a fulfilled order's delivery has been handed over, for the
 * Delivered mark beside its status (admin #272). Deliveries themselves
 * are run on the web (2026-12-10); this only reads the order's delivery.
 * Asked only for a fulfilled order, by someone who can see deliveries.
 */
export function useOrderDelivered(orderId: string | undefined, enabled: boolean) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const { data } = useQuery({
    queryKey: ["deliveries", "order", orderId],
    enabled:
      enabled && !!orderId && !!session?.backendTokens?.accessToken,
    staleTime: 60 * 1000,
    retry: false,
    queryFn: async (): Promise<{ status?: string } | null> => {
      const res = await axios.get(`/api/deliveries/order/${orderId}`);
      return res.data.data ?? null;
    },
  });
  return data?.status === "delivered";
}

/** Whether an order list row's delivery has been handed over. */
export function isDelivered(
  status: string | null | undefined,
  deliveryStatus: string | null | undefined,
) {
  return status === "fulfilled" && deliveryStatus === "delivered";
}
