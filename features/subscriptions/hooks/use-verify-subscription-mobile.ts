// hooks/use-verify-subscription-mobile.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export function useVerifySubscriptionMobile() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (reference: string) => {
      const res = await axios.post("/api/subscriptions/verify", { reference });
      return res.data.data;
    },
    onSuccess: (summary) => {
      // Verify returns the fresh billing summary — write it straight into
      // the cache instead of invalidating and refetching.
      if (summary) {
        qc.setQueryData(["subscriptions", "billing-summary"], summary);
      } else {
        qc.invalidateQueries({
          queryKey: ["subscriptions", "billing-summary"],
        });
      }
    },
  });
}
