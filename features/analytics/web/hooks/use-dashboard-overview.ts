import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";

type RangeParams = { from: string; to: string; storeId?: string | null };

export type DashboardOverview = {
  pageViews: number;
  visits: number;
  pagesPerVisit: number;
  bounceRate: number; // 0..1
  deltas?: {
    pageViews: { change: number; changePct: number | null };
    visits: { change: number; changePct: number | null };
    pagesPerVisit: { change: number; changePct: number | null };
    bounceRate: { change: number; changePct: number | null };
  };
};

function useEnabled(params: RangeParams) {
  const { session } = useAuthStore();
  return Boolean(
    session?.backendTokens?.accessToken && params.from && params.to,
  );
}

function cleanParams(p: RangeParams) {
  return { from: p.from, to: p.to, storeId: p.storeId ?? undefined };
}

export function useDashboardOverview(
  params: RangeParams & { enabled?: boolean },
) {
  const axios = useAxiosAuth();
  const normalized = cleanParams(params);

  return useQuery<DashboardOverview>({
    queryKey: ["analytics-dashboard-overview", normalized],
    enabled: useEnabled(params) && (params.enabled ?? true),
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const res = await axios.get("/api/analytics/dashboard/overview", {
        params: normalized,
      });
      return res.data.data ?? res.data;
    },
  });
}
