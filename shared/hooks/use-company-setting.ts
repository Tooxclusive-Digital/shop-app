import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "./use-axios-auth";
import { useAuthStore } from "../store/auth-store";

/**
 * Generic boolean company-setting by key — mirrors admin web's
 * use-merchant-approval-enabled.ts / use-invoicing-enabled.ts, which both
 * read/write GET|PATCH /api/company-settings against a jsonb key/value row
 * on company_settings. Key constants must match the backend's exactly
 * (see appointments.service.ts's REQUIRE_MERCHANT_APPROVAL_SETTING_KEY and
 * invoicing-enabled.ts's INVOICING_ENABLED_SETTING_KEY).
 */
export function useGetCompanySettingBoolean(key: string) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();

  return useQuery({
    queryKey: ["company-settings", "key", key],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<boolean> => {
      const res = await axios.get("/api/company-settings/key", {
        params: { key },
      });
      return (res.data.data ?? res.data)?.value === true;
    },
  });
}

export function useSetCompanySettingBoolean(key: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (enabled: boolean) => {
      await axios.patch("/api/company-settings", { key, value: enabled });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["company-settings", "key", key] });
    },
  });
}
