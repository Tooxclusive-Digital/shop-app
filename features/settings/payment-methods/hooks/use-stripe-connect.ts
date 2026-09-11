import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";

const BASE = "/api/payments/admin/stores/stripe-connect";

// Same deep-link redirect convention as use-google-calendar-connection.ts —
// Stripe's hosted onboarding ends in a real server-side redirect, so a plain
// openAuthSessionAsync is enough here too.
const REDIRECT_URL = Linking.createURL("payment-callback");

export type StripeConnectStatus = {
  connected: boolean;
  accountId: string | null;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
  requirementsDue: string[];
  country: string | null;
  defaultCurrency: string | null;
  /** True once Stripe will actually accept charges — a merchant can finish
   * onboarding and still be restricted pending review, so this, not
   * `connected`, is what gates offering Stripe at checkout. */
  readyForCheckout: boolean;
};

export function useStripeConnectStatus(enabled = true) {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: ["stripe-connect", "status", activeStoreId],
    enabled: enabled && !!activeStoreId,
    queryFn: async (): Promise<StripeConnectStatus> => {
      const res = await axios.get(`${BASE}/status`, {
        params: { storeId: activeStoreId },
      });
      return res.data?.data ?? res.data;
    },
  });
}

/**
 * Starts (or resumes) Stripe's hosted onboarding.
 *
 * Safe to call repeatedly: the backend creates the connected account once
 * and reuses it, minting only a fresh link — account links are single-use
 * and expire, so a merchant who abandons halfway just gets a new one.
 */
export function useStartStripeOnboarding() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async () => {
      const res = await axios.post(`${BASE}/onboarding-link`, {
        storeId: activeStoreId,
      });
      const url = (res.data?.data ?? res.data)?.url as string | undefined;
      if (!url) throw new Error("Missing onboarding URL from backend");

      const result = await WebBrowser.openAuthSessionAsync(url, REDIRECT_URL);
      // Dismissing the browser isn't a failure — Stripe onboarding is
      // multi-step and merchants routinely come back later. The status
      // refetch below tells us where they actually got to.
      return result.type;
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["stripe-connect", "status", activeStoreId],
      });
      qc.invalidateQueries({ queryKey: ["payment-methods"] });
    },
  });
}

/** Opens Stripe's hosted Express dashboard, where the merchant manages
 * payouts and sees their balance. */
export function useOpenStripeDashboard() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async () => {
      const res = await axios.post(`${BASE}/dashboard-link`, {
        storeId: activeStoreId,
      });
      const url = (res.data?.data ?? res.data)?.url as string | undefined;
      if (!url) throw new Error("Missing dashboard URL from backend");

      await WebBrowser.openBrowserAsync(url);
    },
  });
}

export function useDisconnectStripe() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async () => {
      const res = await axios.post(`${BASE}/disconnect`, {
        storeId: activeStoreId,
      });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["stripe-connect", "status", activeStoreId],
      });
      qc.invalidateQueries({ queryKey: ["payment-methods"] });
    },
  });
}
