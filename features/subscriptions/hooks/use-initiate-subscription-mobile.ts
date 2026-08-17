import { useMutation } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getPaystackCallbackUrl } from "./use-paystack-checkout";

export function useInitiateSubscriptionMobile() {
  const axios = useAxiosAuth();
  return useMutation({
    mutationFn: async (payload: {
      planId: string;
      billingCycle: "monthly" | "annual";
    }) => {
      const res = await axios.post("/api/subscriptions/initiate", {
        ...payload,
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
