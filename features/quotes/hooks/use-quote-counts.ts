import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

type StatusCountsResponse = {
  all: number;
  byStatus: Record<string, number>;
};

export function useQuoteCountsForTabs(storeId: string | null) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const enabled = Boolean(session?.backendTokens?.accessToken) && !!storeId;

  const query = useQuery({
    queryKey: ["quotes", "status-counts", storeId],
    enabled,
    staleTime: 30_000,
    queryFn: async (): Promise<StatusCountsResponse> => {
      const res = await axios.get("/api/quotes/status-counts", {
        params: { storeId },
      });
      return res.data.data;
    },
  });

  const byStatus = query.data?.byStatus ?? {};

  return {
    all: query.data?.all ?? 0,
    new: byStatus.new ?? 0,
    inProgress: byStatus.in_progress ?? 0,
    converted: byStatus.converted ?? 0,
    archived: byStatus.archived ?? 0,
  };
}
