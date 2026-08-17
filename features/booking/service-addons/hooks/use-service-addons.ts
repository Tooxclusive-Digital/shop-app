import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type {
  ServiceAddon,
  CreateServiceAddonPayload,
  UpdateServiceAddonPayload,
} from "../types/service-addon.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useServiceAddons() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: ["booking-service-addons", activeStoreId ?? "none"],
    enabled: enabled && !!activeStoreId,
    queryFn: async (): Promise<ServiceAddon[]> => {
      const res = await axios.get("/api/booking/service-addons", {
        params: { storeId: activeStoreId },
      });
      return res.data?.data ?? res.data;
    },
  });
}

export function useCreateServiceAddon() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateServiceAddonPayload) => {
      const res = await axios.post("/api/booking/service-addons", payload);
      return res.data?.data ?? res.data;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-service-addons"] }),
  });
}

export function useUpdateServiceAddon(addonId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateServiceAddonPayload) => {
      const res = await axios.patch(
        `/api/booking/service-addons/${addonId}`,
        payload,
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-service-addons"] }),
  });
}

export function useDeleteServiceAddon(addonId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await axios.delete(`/api/booking/service-addons/${addonId}`);
      return res.data?.data ?? res.data;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-service-addons"] }),
  });
}
