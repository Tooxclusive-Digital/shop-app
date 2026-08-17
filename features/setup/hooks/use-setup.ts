import { useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

type SetupDomain = { domain: string; isPrimary?: boolean };

export type SetupCreateStorePayload = {
  name: string;
  slug: string;
  defaultCurrency?: string;
  defaultLocale?: "en-NG" | "en-US";
  isActive?: boolean;
  domains: SetupDomain[];
  companySize?: string;
  industry?: string;
  useCase?: string;
  supportedCurrencies?: string[];
};

export type SetupCreateStoreResponse = {
  store: { id: string; name: string; slug: string };
  domains: Array<{ id: string; domain: string; isPrimary: boolean }>;
};

export function useCreateStoreWithDomains() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: SetupCreateStorePayload) => {
      const res = await axios.post("/api/setup/store", payload);
      // Not wrapped in a { status, data } envelope — SetupController has no
      // ResponseInterceptor, unlike most other admin routes.
      return res.data as SetupCreateStoreResponse;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["stores"] });
    },
  });
}

export function useCompleteSetup() {
  const axios = useAxiosAuth();

  return useMutation({
    mutationFn: async () => {
      const res = await axios.post("/api/setup/complete", {});
      return res.data as { ok: boolean; alreadyCompleted: boolean };
    },
  });
}
