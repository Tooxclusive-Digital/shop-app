import { useQuery, useMutation } from "@tanstack/react-query";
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
