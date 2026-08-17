import { useMutation } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getPaystackCallbackUrl } from "./use-paystack-checkout";

export function useInitiateTopup() {
  const axios = useAxiosAuth();
  return useMutation({
    mutationFn: async (credits: number) => {
      const res = await axios.post("/api/subscriptions/credits/initiate", {
        credits,
        callbackUrl: getPaystackCallbackUrl(),
      });
      return res.data.data as {
        accessCode: string;
        reference: string;
        authorizationUrl: string;
      };
    },
  });
}
