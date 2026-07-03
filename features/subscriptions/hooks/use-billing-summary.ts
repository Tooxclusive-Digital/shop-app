import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type {
  CompanySubscription,
  CreditTopupRequest,
  SubscriptionInvoice,
} from "../types/subscriptions.types";

export function useBillingSummary() {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  return useQuery({
    queryKey: ["subscriptions", "billing-summary"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const res = await axios.get("/api/subscriptions/billing-summary");
      return res.data.data as {
        subscription: CompanySubscription | null;
        topups: CreditTopupRequest[];
        invoices: SubscriptionInvoice[];
      };
    },
  });
}
