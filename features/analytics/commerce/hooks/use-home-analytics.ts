import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type { FulfillmentStats } from "@/features/analytics/extended/types/extended-analytics.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export type HomeAnalyticsParams = {
  from: string;
  to: string;
  storeId?: string | null;
  salesPreset?: string;
  compareMode?: "wow" | "mom" | "yoy" | "custom";
  bucket?: "day" | "week" | "month";
  enabled?: boolean;
};

export function useHomeAnalytics(params: HomeAnalyticsParams) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { enabled: paramsEnabled, ...queryParams } = params;

  return useQuery({
    queryKey: ["home-analytics", queryParams],
    enabled:
      enabled &&
      Boolean(params.from) &&
      Boolean(params.to) &&
      (paramsEnabled ?? true),
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const base = {
        from: params.from,
        to: params.to,
        ...(params.storeId ? { storeId: params.storeId } : {}),
      };

      // Fetched separately on purpose: the extended overview is plan-gated
      // (analyticsDeep, Growth+). A 403 there must not take down the
      // ungated commerce data with it.
      const [commerceRes, extendedRes] = await Promise.allSettled([
        axios.get("/api/analytics/commerce/admin/overview", {
          params: {
            ...base,
            salesPreset: params.salesPreset ?? "30d",
            topProductsLimit: 5,
            recentOrdersLimit: 10,
            paymentsLimit: 5,
            topProductsBy: "revenue",
          },
        }),
        axios.get("/api/analytics/extended/admin/overview", {
          params: {
            ...base,
            compareMode: params.compareMode ?? "mom",
            bucket: params.bucket ?? "day",
            abcLimit: 20,
          },
        }),
      ]);

      if (commerceRes.status === "rejected") throw commerceRes.reason;

      const commerce = commerceRes.value.data.data ?? commerceRes.value.data;
      const extended =
        extendedRes.status === "fulfilled"
          ? (extendedRes.value.data.data ?? extendedRes.value.data)
          : null;

      return {
        // From commerce/admin/overview
        grossCards: commerce.grossCards,
        salesTimeseries: commerce.salesTimeseries as {
          t: string;
          orders: number;
          salesMinor: number;
        }[],
        latestPayments: commerce.latestPayments,
        recentOrders: commerce.recentOrders,
        topProducts: commerce.topProducts,
        salesRange: commerce.salesRange,
        invoiceSummary: commerce.invoiceSummary as
          | {
              unpaid: { count: number; outstandingBalanceMinor: number };
              overdue: { count: number; outstandingBalanceMinor: number };
              outstanding: { count: number; outstandingBalanceMinor: number };
              partiallyPaid: { count: number; outstandingBalanceMinor: number };
              byStatus: Record<
                string,
                { count: number; outstandingBalanceMinor: number }
              >;
            }
          | undefined,

        // From extended/admin/overview
        salesCards: extended?.salesCards,
        abcClassification: extended?.abcClassification as {
          productId: string;
          variantId: string | null;
          productName: string | null;
          variantTitle: string | null;
          revenueMinor: number;
          quantity: number;
          revenueShare: number;
          tier: "A" | "B" | "C";
        }[],
        sellThrough: extended?.sellThrough as {
          variantId: string;
          productName: string | null;
          variantTitle: string | null;
          sku: string | null;
          unitsSold: number;
          unitsAvailable: number;
          sellThroughRate: number;
        }[],
        newVsReturning: extended?.newVsReturning as {
          period: string;
          newCustomers: number;
          returningCustomers: number;
          newRevenue: number;
          returningRevenue: number;
        }[],
        // Was a hand-typed inline shape missing `change` (Delta has
        // current/previous/change/changePct) — a real mismatch, invisible
        // until a consumer actually typed against the shared Delta/
        // FulfillmentStats types (see FulfillmentCards). Using the shared
        // type directly instead of a second, drifted copy of it.
        fulfillment: extended?.fulfillment as FulfillmentStats,
      };
    },
  });
}
