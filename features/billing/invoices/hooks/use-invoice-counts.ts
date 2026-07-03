import { useQueries } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export function useInvoiceCountsForTabs(storeId: string | null) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const enabled = Boolean(session?.backendTokens?.accessToken);

  const queries = useQueries({
    queries: [
      { key: "all", status: undefined },
      { key: "draft", status: "draft" },
      { key: "issued", status: "issued" },
      { key: "paid", status: "paid" },
    ].map(({ key, status }) => ({
      queryKey: ["invoices", "count", key, storeId],
      enabled,
      staleTime: 30_000,
      queryFn: async (): Promise<number> => {
        const params: any = { limit: 1, offset: 0 };
        if (status) params.status = status;
        if (storeId) params.storeId = storeId;
        const res = await axios.get("/api/invoices", { params });
        return Number(res.data.data?.count ?? 0);
      },
    })),
  });

  return {
    all: queries[0].data ?? 0,
    draft: queries[1].data ?? 0,
    issued: queries[2].data ?? 0,
    paid: queries[3].data ?? 0,
  };
}
