import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";

type RangeParams = { from: string; to: string; storeId?: string | null };

export type TrafficSourceRow = {
  source: string;
  visits: number;
  share: number;
  previousVisits: number;
  changePct: number | null;
};

export type TrafficSources = {
  total: number;
  previousTotal: number;
  sources: TrafficSourceRow[];
};

export type FunnelStep = {
  step: "visits" | "add_to_cart" | "begin_checkout" | "purchase";
  sessions: number;
  rateFromPrevious: number;
};

export type ConversionFunnel = {
  steps: FunnelStep[];
  overallConversion: number;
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

export function useTrafficSources(
  params: RangeParams & { limit?: number; enabled?: boolean },
) {
  const axios = useAxiosAuth();
  const normalized = { ...cleanParams(params), limit: params.limit ?? 8 };

  return useQuery<TrafficSources>({
    queryKey: ["analytics-traffic-sources", normalized],
    enabled: useEnabled(params) && (params.enabled ?? true),
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const res = await axios.get("/api/analytics/dashboard/traffic-sources", {
        params: normalized,
      });
      return res.data.data ?? res.data;
    },
  });
}

export function useConversionFunnel(
  params: RangeParams & { enabled?: boolean },
) {
  const axios = useAxiosAuth();
  const normalized = cleanParams(params);

  return useQuery<ConversionFunnel>({
    queryKey: ["analytics-funnel", normalized],
    enabled: useEnabled(params) && (params.enabled ?? true),
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const res = await axios.get("/api/analytics/dashboard/funnel", {
        params: normalized,
      });
      return res.data.data ?? res.data;
    },
  });
}
