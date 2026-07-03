import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { LedgerTab, LedgerListResponse } from "../types/ledger.type";
import { LEDGER_TAB_TO_TYPES } from "../types/ledger.type";

export type LedgerQueryParams = {
  tab?: LedgerTab;
  limit?: number;
  offset?: number;
  locationId?: string;
  orderId?: string;
  q?: string;
};

export function useGetLedger(params: LedgerQueryParams) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const enabled = Boolean(session?.backendTokens?.accessToken);

  return useQuery({
    queryKey: ["inventory", "ledger", params],
    enabled,
    queryFn: async (): Promise<LedgerListResponse> => {
      const types = params.tab ? LEDGER_TAB_TO_TYPES[params.tab] : undefined;

      const res = await axios.get("/api/inventory/movements", {
        params: {
          limit: params.limit ?? 50,
          offset: params.offset ?? 0,
          locationId: params.locationId || undefined,
          orderId: params.orderId || undefined,
          q: params.q || undefined,
          "type[]": types ?? undefined,
        },
      });

      return res.data.data as LedgerListResponse;
    },
  });
}
