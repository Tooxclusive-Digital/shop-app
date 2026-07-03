// hooks/use-verify-topup-mobile.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export function useVerifyTopupMobile() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (reference: string) => {
      await axios.post("/api/subscriptions/credits/verify", { reference });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["subscriptions"] });
    },
  });
}
