import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type { CompanySubscription } from "../types/subscriptions.types";

/**
 * Current subscription via /subscriptions/me — deliberately open to every
 * role (unlike billing-summary, which needs credits.read), so app-wide
 * checks like the suspension gate work for staff accounts too.
 */
export function useMySubscription() {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  return useQuery({
    queryKey: ["subscriptions", "me"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const res = await axios.get("/api/subscriptions/me");
      return (res.data.data ?? res.data) as CompanySubscription | null;
    },
  });
}
