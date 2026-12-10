import {
  useQuery,
  useMutation,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { Payment, ListPaymentsParams } from "../types/payment.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetPayments(
  params: ListPaymentsParams,
  opts?: { enabled?: boolean },
) {
  const axios = useAxiosAuth();
  const enabled = useEnabled() && (opts?.enabled ?? true);

  return useQuery({
    queryKey: ["billing", "payments", "list", params],
    enabled,
    queryFn: async (): Promise<Payment[]> => {
      const res = await axios.get("/api/payments", { params });
      const raw = res.data.data;
      return Array.isArray(raw) ? raw : (raw?.rows ?? []);
    },
  });
}

const PAYMENTS_PAGE_SIZE = 50;

/**
 * Payments Received, 50 at a time with the next page fetched on scroll,
 * and searched on the server (admin #154). It loaded the first 100 and
 * stopped there, with no search.
 */
export function useInfinitePayments(params: {
  storeId?: string | null;
  /** Payer, reference, invoice or order number. */
  q?: string;
  /** Only these methods, comma-separated ("pos,card_manual"); backend
   * feat/app-2.0.2-support. An older backend ignores it. */
  method?: string;
}) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useInfiniteQuery({
    queryKey: ["billing", "payments", "infinite", params],
    enabled: enabled && !!params.storeId,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const res = await axios.get("/api/payments", {
        params: {
          storeId: params.storeId,
          q: params.q || undefined,
          method: params.method || undefined,
          limit: PAYMENTS_PAGE_SIZE,
          offset: pageParam,
          withCount: true,
        },
      });
      const raw = res.data.data;
      const rows: Payment[] = Array.isArray(raw) ? raw : (raw?.rows ?? []);
      const count: number = Array.isArray(raw)
        ? rows.length
        : Number(raw?.count ?? rows.length);
      return { rows, count, offset: pageParam };
    },
    getNextPageParam: (last) => {
      const next = last.offset + PAYMENTS_PAGE_SIZE;
      return next < last.count ? next : undefined;
    },
  });
}

export function useGeneratePaymentReceiptPdf() {
  const axios = useAxiosAuth();

  return useMutation({
    mutationFn: async (paymentId: string) => {
      const res = await axios.post(
        `/api/payments/admin/${paymentId}/receipt/pdf`,
      );
      const payload = res.data as any;
      const data = payload?.pdfUrl ? payload : payload?.data;
      if (!data?.pdfUrl) throw new Error("Receipt PDF URL missing");
      return data as { pdfUrl: string };
    },
  });
}
