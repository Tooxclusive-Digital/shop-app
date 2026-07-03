import { useQueries } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { QuoteStatus } from "../types/quote.type";

export function useQuoteCountsForTabs(storeId: string | null) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const enabled = Boolean(session?.backendTokens?.accessToken) && !!storeId;

  const queries = useQueries({
    queries: [
      { key: "all", status: undefined as QuoteStatus | undefined },
      { key: "new", status: "new" as QuoteStatus },
      { key: "in_progress", status: "in_progress" as QuoteStatus },
      { key: "converted", status: "converted" as QuoteStatus },
      { key: "archived", status: "archived" as QuoteStatus },
    ].map(({ key, status }) => ({
      queryKey: ["quotes", "count", key, storeId],
      enabled,
      staleTime: 30_000,
      queryFn: async (): Promise<number> => {
        const params: any = { storeId, limit: 1, offset: 0 };
        if (status) params.status = status;
        const res = await axios.get("/api/quotes", { params });
        return Number(res.data.data?.count ?? 0);
      },
    })),
  });

  return {
    all: queries[0].data ?? 0,
    new: queries[1].data ?? 0,
    inProgress: queries[2].data ?? 0,
    converted: queries[3].data ?? 0,
    archived: queries[4].data ?? 0,
  };
}
