import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { SubscriptionPlan } from "../types/subscriptions.types";

export function usePlans() {
  const axios = useAxiosAuth();

  return useQuery({
    queryKey: ["subscriptions", "plans"],
    queryFn: async (): Promise<SubscriptionPlan[]> => {
      const res = await axios.get("/api/subscriptions/plans");
      return res.data.data ?? res.data;
    },
  });
}
