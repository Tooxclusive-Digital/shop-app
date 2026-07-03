import { useQueries } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export function useOrderCountsForTabs(storeId: string | null) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const enabled = Boolean(session?.backendTokens?.accessToken);

  const queries = useQueries({
    queries: [
      { key: "all", status: undefined },
      { key: "draft", status: "draft" },
      { key: "on_hold", status: "pending_payment" },
      { key: "paid", status: "paid" },
      { key: "lay_buy", status: "lay_buy" },
      { key: "awaiting_dispatch", status: "awaiting_dispatch" },
      { key: "refunded", status: "refunded" },
      { key: "fulfilled", status: "fulfilled" },
      { key: "cancelled", status: "cancelled" },
    ].map(({ key, status }) => ({
      queryKey: ["orders", "count", key, storeId],
      enabled,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      queryFn: async (): Promise<number> => {
        const params: any = { limit: 1, offset: 0 };
        if (status) params.status = status;
        if (storeId) params.storeId = storeId;
        const res = await axios.get("/api/orders", { params });
        return Number(res.data.data.count ?? 0);
      },
    })),
  });

  return {
    all: queries[0].data ?? 0,
    draft: queries[1].data ?? 0,
    onHold: queries[2].data ?? 0,
    paid: queries[3].data ?? 0,
    layBuy: queries[4].data ?? 0,
    awaitingDispatch: queries[5].data ?? 0,
    refunded: queries[6].data ?? 0,
    fulfilled: queries[7].data ?? 0,
    cancelled: queries[8].data ?? 0,
  };
}
