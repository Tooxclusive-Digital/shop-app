import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { InventoryLocation, LocationPayload } from "../types/location.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

function codeify(name: string) {
  return name
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export { codeify };

export function useGetLocations() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: ["inventory-locations", activeStoreId ?? "all"],
    enabled: enabled && Boolean(activeStoreId),
    queryFn: async () => {
      const res = await axios.get("/api/inventory/locations", {
        params: { storeId: activeStoreId },
      });
      return (res.data.data ?? res.data) as InventoryLocation[];
    },
  });
}

export function useCreateLocation() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: LocationPayload) => {
      const res = await axios.post("/api/inventory/locations", payload);
      return (res.data.data ?? res.data) as InventoryLocation;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory-locations"] });
    },
  });
}

export function useUpdateLocation(id: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<LocationPayload>) => {
      const res = await axios.patch(`/api/inventory/locations/${id}`, payload);
      return (res.data.data ?? res.data) as InventoryLocation;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory-locations"] });
    },
  });
}

export function useDeleteLocation() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await axios.delete(`/api/inventory/locations/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory-locations"] });
    },
  });
}
