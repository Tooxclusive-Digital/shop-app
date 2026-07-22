import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import type {
  DispatchStatus,
  DispatchListItem,
  DispatchDetail,
} from "../types/dispatch.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useListDispatches(status?: DispatchStatus) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();
  // Skip the request entirely for roles that can't read dispatches —
  // the backend would just 403 it.
  const { permissions } = useAuthPermissions();
  const canReadDispatches = permissions.includes("inventory.dispatches.read");

  return useQuery({
    queryKey: ["inventory", "dispatches", activeStoreId, status ?? "all"],
    enabled: enabled && !!activeStoreId && canReadDispatches,
    queryFn: async (): Promise<DispatchListItem[]> => {
      const res = await axios.get("/api/orders/dispatches", {
        params: { storeId: activeStoreId, status },
      });
      return res.data.data;
    },
  });
}

export function useGetDispatch(orderId: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["inventory", "dispatch", orderId],
    enabled: enabled && !!orderId,
    queryFn: async (): Promise<DispatchDetail> => {
      const res = await axios.get(`/api/orders/${orderId}/dispatch`);
      return res.data.data;
    },
  });
}

export function useConfirmDispatch() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderId,
      storeId,
      note,
    }: {
      orderId: string;
      storeId: string;
      note?: string;
    }) => {
      const res = await axios.post(`/api/orders/${orderId}/confirm-dispatch`, {
        storeId,
        note,
      });
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory", "dispatches"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useCancelDispatch() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      orderId,
      note,
    }: {
      orderId: string;
      note?: string;
    }) => {
      const res = await axios.post(`/api/orders/${orderId}/cancel-dispatch`, {
        note,
      });
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory", "dispatches"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}
