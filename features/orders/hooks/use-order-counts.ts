import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

type StatusCountsResponse = {
  all: number;
  byStatus: Record<string, number>;
};

export function useOrderCountsForTabs(
  storeId: string | null,
  /** Off for people who can't read orders (Home asks for everyone). */
  allowed = true,
) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const enabled =
    allowed && Boolean(session?.backendTokens?.accessToken) && !!storeId;

  const query = useQuery({
    queryKey: ["orders", "status-counts", storeId],
    enabled,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<StatusCountsResponse> => {
      const res = await axios.get("/api/orders/status-counts", {
        params: { storeId },
      });
      return res.data.data;
    },
  });

  const byStatus = query.data?.byStatus ?? {};

  return {
    all: query.data?.all ?? 0,
    draft: byStatus.draft ?? 0,
    onHold: byStatus.pending_payment ?? 0,
    paid: byStatus.paid ?? 0,
    layBuy: byStatus.lay_buy ?? 0,
    awaitingDispatch: byStatus.awaiting_dispatch ?? 0,
    refunded: byStatus.refunded ?? 0,
    fulfilled: byStatus.fulfilled ?? 0,
    cancelled: byStatus.cancelled ?? 0,
  };
}
