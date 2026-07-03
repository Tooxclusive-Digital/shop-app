import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";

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
};

export function useHomeAnalytics(params: HomeAnalyticsParams) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["home-analytics", params],
    enabled: enabled && Boolean(params.from) && Boolean(params.to),
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const base = {
        from: params.from,
        to: params.to,
        ...(params.storeId ? { storeId: params.storeId } : {}),
      };

      const [commerceRes, extendedRes] = await Promise.all([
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

      const commerce = commerceRes.data.data ?? commerceRes.data;
      const extended = extendedRes.data.data ?? extendedRes.data;

      return {
        // From commerce/admin/overview
        grossCards: commerce.grossCards,
        salesTimeseries: commerce.salesTimeseries as Array<{
          t: string;
          orders: number;
          salesMinor: number;
        }>,
        latestPayments: commerce.latestPayments,
        recentOrders: commerce.recentOrders,
        topProducts: commerce.topProducts,
        salesRange: commerce.salesRange,

        // From extended/admin/overview
        salesCards: extended.salesCards,
        abcClassification: extended.abcClassification as Array<{
          productId: string;
          variantId: string | null;
          productName: string | null;
          variantTitle: string | null;
          revenueMinor: number;
          quantity: number;
          revenueShare: number;
          tier: "A" | "B" | "C";
        }>,
        sellThrough: extended.sellThrough as Array<{
          variantId: string;
          productName: string | null;
          variantTitle: string | null;
          sku: string | null;
          unitsSold: number;
          unitsAvailable: number;
          sellThroughRate: number;
        }>,
        newVsReturning: extended.newVsReturning as Array<{
          period: string;
          newCustomers: number;
          returningCustomers: number;
          newRevenue: number;
          returningRevenue: number;
        }>,
        fulfillment: extended.fulfillment as {
          avgFulfillmentHours: {
            current: number;
            previous: number;
            changePct: number | null;
          };
          onTimeRate: {
            current: number;
            previous: number;
            changePct: number | null;
          };
          totalFulfilled: {
            current: number;
            previous: number;
            changePct: number | null;
          };
        },
      };
    },
  });
}
