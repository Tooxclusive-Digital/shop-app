import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type {
  BookingResource,
  BookingResourceWithServices,
  CreateResourcePayload,
  UpdateResourcePayload,
} from "../types/resource.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useResources() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: ["booking-resources", activeStoreId ?? "none"],
    enabled: enabled && !!activeStoreId,
    queryFn: async (): Promise<BookingResource[]> => {
      const res = await axios.get("/api/booking/resources", {
        params: { storeId: activeStoreId },
      });
      return res.data?.data ?? res.data;
    },
  });
}

export function useResource(resourceId: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["booking-resource", resourceId],
    enabled: enabled && !!resourceId,
    queryFn: async (): Promise<BookingResourceWithServices> => {
      const res = await axios.get(`/api/booking/resources/${resourceId}`);
      return res.data?.data ?? res.data;
    },
  });
}

export function useCreateResource() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateResourcePayload) => {
      const res = await axios.post("/api/booking/resources", payload);
      return res.data?.data ?? res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["booking-resources"] }),
  });
}

export function useUpdateResource(resourceId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateResourcePayload) => {
      const res = await axios.patch(
        `/api/booking/resources/${resourceId}`,
        payload,
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["booking-resources"] });
      qc.invalidateQueries({ queryKey: ["booking-resource", resourceId] });
    },
  });
}

export function useDeleteResource(resourceId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await axios.delete(`/api/booking/resources/${resourceId}`);
      return res.data?.data ?? res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["booking-resources"] }),
  });
}
