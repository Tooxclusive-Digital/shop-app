import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import {
  CommerceGrossSalesCards,
  DashboardRangeParams,
  LatestPaymentRow,
  OrdersByChannelPoint,
  RecentOrderRow,
  SalesTimeseriesPoint,
  TopProductRow,
} from "../types/commerce-analytics.type";

export type SalesChartPreset =
  | "30m"
  | "12h"
  | "today"
  | "yesterday"
  | "last_week"
  | "last_month"
  | "7d"
  | "30d"
  | "90d"
  | "365d"
  | "12m";

type BundleParams = DashboardRangeParams & {
  topProductsLimit?: number;
  recentOrdersLimit?: number;
  paymentsLimit?: number;
  topProductsBy?: "revenue" | "units";
};

type BundleResult = {
  grossCards: CommerceGrossSalesCards;
  salesTimeseries: SalesTimeseriesPoint[];
  topProducts: TopProductRow[];
  recentOrders: RecentOrderRow[];
  latestPayments: LatestPaymentRow[];
  bucket: "15m" | "day" | "month";
};

function useHasToken() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useCommerceOverviewBundle(params: BundleParams) {
  const axios = useAxiosAuth();
  const hasToken = useHasToken();

  const normalized = {
    from: params.from,
    to: params.to,
    storeId: params.storeId ?? undefined,
    topProductsLimit: params.topProductsLimit ?? 5,
    recentOrdersLimit: params.recentOrdersLimit ?? 10,
    paymentsLimit: params.paymentsLimit ?? 5,
    topProductsBy: params.topProductsBy ?? "revenue",
  };

  return useQuery<BundleResult>({
    queryKey: ["analytics-commerce-bundle", normalized],
    enabled: hasToken && !!normalized.from && !!normalized.to,
    queryFn: async () => {
      // Fire all requests in parallel
      const [
        grossCards,
        timeseries,
        topProducts,
        recentOrders,
        latestPayments,
      ] = await Promise.all([
        axios.get("/api/analytics/commerce/admin/gross-sales-cards", {
          params: {
            from: normalized.from,
            to: normalized.to,
            storeId: normalized.storeId,
          },
        }),
        axios.get("/api/analytics/commerce/admin/sales-timeseries", {
          params: { preset: "30d", storeId: normalized.storeId },
        }),
        axios.get("/api/analytics/commerce/admin/top-products", {
          params: {
            from: normalized.from,
            to: normalized.to,
            storeId: normalized.storeId,
            limit: normalized.topProductsLimit,
            by: normalized.topProductsBy,
          },
        }),
        axios.get("/api/analytics/commerce/admin/recent-orders", {
          params: {
            from: normalized.from,
            to: normalized.to,
            storeId: normalized.storeId,
            limit: normalized.recentOrdersLimit,
            includeUnpaid: true,
            orderBy: "createdAt",
            itemsPerOrder: 3,
          },
        }),
        axios.get("/api/analytics/commerce/admin/latest-payments", {
          params: {
            from: normalized.from,
            to: normalized.to,
            storeId: normalized.storeId,
            limit: normalized.paymentsLimit,
          },
        }),
      ]);

      const days =
        (new Date(normalized.to).getTime() -
          new Date(normalized.from).getTime()) /
        (24 * 60 * 60 * 1000);
      const bucket: "15m" | "day" | "month" =
        days <= 1.05 ? "15m" : days >= 330 ? "month" : "day";

      return {
        grossCards: grossCards.data.data ?? grossCards.data,
        salesTimeseries: timeseries.data.data ?? timeseries.data,
        topProducts: topProducts.data.data ?? topProducts.data,
        recentOrders: recentOrders.data.data ?? recentOrders.data,
        latestPayments: latestPayments.data.data ?? latestPayments.data,
        bucket,
      };
    },
  });
}

export function useCommerceSalesTimeseries(
  params: { preset: SalesChartPreset; storeId?: string | null },
  session?: any,
) {
  const axios = useAxiosAuth();
  const { session: authSession } = useAuthStore();
  const hasToken = Boolean(
    (session ?? authSession)?.backendTokens?.accessToken,
  );

  return useQuery<SalesTimeseriesPoint[]>({
    queryKey: ["analytics-commerce-sales-timeseries", params],
    enabled: hasToken && !!params.preset,
    queryFn: async () => {
      const res = await axios.get(
        "/api/analytics/commerce/admin/sales-timeseries",
        {
          params: {
            preset: params.preset,
            storeId: params.storeId ?? undefined,
          },
        },
      );
      return res.data.data ?? res.data;
    },
  });
}

export function useCommerceOrdersByChannel(
  params: {
    from: string;
    to: string;
    storeId?: string | null;
    metric?: "orders" | "revenue";
  },
  session?: any,
) {
  const axios = useAxiosAuth();
  const { session: authSession } = useAuthStore();
  const hasToken = Boolean(
    (session ?? authSession)?.backendTokens?.accessToken,
  );

  return useQuery<OrdersByChannelPoint[]>({
    queryKey: ["analytics-commerce-orders-by-channel", params],
    enabled: hasToken && !!params.from && !!params.to,
    queryFn: async () => {
      const res = await axios.get(
        "/api/analytics/commerce/admin/orders-by-channel",
        {
          params: {
            from: params.from,
            to: params.to,
            storeId: params.storeId ?? undefined,
            metric: params.metric ?? "orders",
          },
        },
      );
      return res.data.data ?? res.data;
    },
  });
}
