import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import { NAV_CONTEXT_KEY } from "@/features/more/hooks/use-nav-context";
import type { PluginKey, PluginRow } from "@/features/more/types/plugin.type";

const PLUGINS_KEY = ["company-settings", "plugins"] as const;

/**
 * Features a merchant opts into rather than ones we assume — same
 * reasoning and same endpoint as admin's use-plugins.ts. Backed by
 * company_settings' `plugins.` prefix, not the subscription: the plan
 * governs what is *available*, a plugin governs what the merchant has
 * *turned on*.
 */
export function useGetPlugins() {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();

  return useQuery({
    queryKey: PLUGINS_KEY,
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<PluginRow[]> => {
      const res = await axios.get("/api/company-settings/plugins");
      return res.data.data ?? res.data;
    },
  });
}

export function useSetPlugin() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      key,
      enabled,
    }: {
      key: PluginKey;
      enabled: boolean;
    }) => {
      await axios.patch("/api/company-settings/plugins", { key, enabled });
    },
    // Both keys: this screen reads PLUGINS_KEY for its in-use counts,
    // and the drawer reads the nav context to decide what to show — a
    // toggle has to move both or the drawer lags a screen behind, same
    // as admin's sidebar.
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: PLUGINS_KEY });
      void qc.invalidateQueries({ queryKey: NAV_CONTEXT_KEY });
    },
  });
}
