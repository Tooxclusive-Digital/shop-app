import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";

/**
 * The backend leaves out what the person's role can't see (homeSummaryFor):
 * the sales figures need analytics.read, the website ones analytics.read or
 * Marketing, and each count its own permission. So every figure but the
 * currency can be missing.
 */
export type HomeSummary = {
  currency: string | null;
  grossSalesMinor?: number;
  grossSalesDeltaPct?: number | null;
  fulfilledOrders?: number;
  fulfilledOrdersDeltaPct?: number | null;
  pageViews?: number;
  pageViewsDeltaPct?: number | null;
  visits?: number;
  visitsDeltaPct?: number | null;
  aovMinor?: number;
  aovDeltaPct?: number | null;
  recentOrdersCount?: number;
  ordersOnHoldCount?: number;
  dispatchRequestsCount?: number;
  newQuotesCount?: number;
};

export type HomeSummaryParams = {
  from: string;
  to: string;
  storeId?: string | null;
};

export function useHomeSummary(params: HomeSummaryParams) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const enabled =
    Boolean(session?.backendTokens?.accessToken) &&
    Boolean(params.from) &&
    Boolean(params.to) &&
    Boolean(params.storeId);

  return useQuery<HomeSummary>({
    queryKey: ["dashboard-home-summary", params],
    enabled,
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const res = await axios.get("/api/dashboard/home-summary", {
        params: {
          from: params.from,
          to: params.to,
          ...(params.storeId ? { storeId: params.storeId } : {}),
        },
      });
      return (res.data.data ?? res.data) as HomeSummary;
    },
  });
}

export function hasHomeSummaryData(data?: HomeSummary) {
  if (!data) return false;
  return Boolean(
    data.grossSalesMinor ||
      data.pageViews ||
      data.visits ||
      data.aovMinor ||
      data.fulfilledOrders,
  );
}
