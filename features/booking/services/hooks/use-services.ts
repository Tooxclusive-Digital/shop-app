import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type {
  Service,
  CreateServicePayload,
  UpdateServicePayload,
} from "../types/service.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useServices(opts?: { categoryId?: string }) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: [
      "booking-services",
      activeStoreId ?? "none",
      opts?.categoryId ?? "all",
    ],
    enabled: enabled && !!activeStoreId,
    queryFn: async (): Promise<Service[]> => {
      const res = await axios.get("/api/booking/services", {
        params: { storeId: activeStoreId, categoryId: opts?.categoryId },
      });
      return res.data?.data ?? res.data;
    },
  });
}

export function useService(serviceId: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["booking-service", serviceId],
    enabled: enabled && !!serviceId,
    queryFn: async (): Promise<Service> => {
      const res = await axios.get(`/api/booking/services/${serviceId}`);
      return res.data?.data ?? res.data;
    },
  });
}

export function useCreateService() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateServicePayload) => {
      const res = await axios.post("/api/booking/services", payload);
      return res.data?.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["booking-services"] });
      // Creating a service completes the services_added onboarding step on
      // the backend, so the cached checklist is stale until it refetches.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

export function useUpdateService(serviceId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateServicePayload) => {
      const res = await axios.patch(`/api/booking/services/${serviceId}`, payload);
      return res.data?.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["booking-services"] });
      qc.invalidateQueries({ queryKey: ["booking-service", serviceId] });
    },
  });
}

export function useDeleteService(serviceId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await axios.delete(`/api/booking/services/${serviceId}`);
      return res.data?.data ?? res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["booking-services"] }),
  });
}
