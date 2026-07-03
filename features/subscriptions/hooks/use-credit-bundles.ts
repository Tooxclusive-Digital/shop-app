import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type { CreditBundle } from "../types/subscriptions.types";

export function useCreditBundles() {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  return useQuery({
    queryKey: ["subscriptions", "credits", "bundles"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<CreditBundle[]> => {
      const res = await axios.get("/api/subscriptions/credits/bundles");
      return res.data.data;
    },
  });
}
