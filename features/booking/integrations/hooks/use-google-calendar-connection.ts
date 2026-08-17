import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";

// Same deep-link redirect pattern as use-paystack-checkout.ts, but Google's
// OAuth callback is a genuine, reliable server-side redirect (unlike
// Paystack's hosted checkout, which sometimes never auto-redirected after
// a successful charge) — so this doesn't need that hook's polling race,
// just a plain openAuthSessionAsync.
const REDIRECT_URL = Linking.createURL("payment-callback");

export type GoogleCalendarConnection = {
  id: string;
  storeId: string;
  isActive: boolean;
  googleAccountEmail?: string | null;
  lastError?: string | null;
};

export function useGoogleCalendarConnection() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: ["booking", "google-calendar", "connection", activeStoreId],
    enabled: !!activeStoreId,
    queryFn: async (): Promise<GoogleCalendarConnection | null> => {
      try {
        const res = await axios.get("/api/integrations/google-calendar/admin", {
          params: { storeId: activeStoreId },
        });
        return res.data?.data ?? null;
      } catch (err: any) {
        // Same "not connected yet" convention as admin-web's equivalent
        // query — a 404 here means no connection row exists, not a real
        // error.
        if (err?.response?.status === 404) return null;
        throw err;
      }
    },
  });
}

export function useConnectGoogleCalendar() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async () => {
      const res = await axios.get("/api/integrations/google-calendar/connect", {
        params: { storeId: activeStoreId },
      });
      const url = res.data?.data?.url as string | undefined;
      if (!url) throw new Error("Missing connect URL from backend");

      const result = await WebBrowser.openAuthSessionAsync(url, REDIRECT_URL, {
        preferEphemeralSession: true,
      });
      if (result.type !== "success") {
        throw new Error("Connection cancelled");
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["booking", "google-calendar", "connection", activeStoreId],
      });
    },
  });
}

export function useSetGoogleCalendarEnabled() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async (enabled: boolean) => {
      const res = await axios.patch(
        "/api/integrations/google-calendar/admin/enabled",
        { enabled },
        { params: { storeId: activeStoreId } },
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["booking", "google-calendar", "connection", activeStoreId],
      });
    },
  });
}

export function useDisconnectGoogleCalendar() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async () => {
      const res = await axios.delete("/api/integrations/google-calendar/admin", {
        params: { storeId: activeStoreId },
      });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["booking", "google-calendar", "connection", activeStoreId],
      });
    },
  });
}
