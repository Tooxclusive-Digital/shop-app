import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type {
  PickupLocation,
  CreatePickupLocationInput,
  UpdatePickupLocationInput,
} from "../types/pickup-location.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetPickupLocations() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: ["pickup", "locations", activeStoreId],
    enabled: enabled && !!activeStoreId,
    queryFn: async (): Promise<PickupLocation[]> => {
      const res = await axios.get("/api/pickup/admin", {
        params: { storeId: activeStoreId },
      });
      return res.data.data;
    },
  });
}

export function useCreatePickupLocation() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreatePickupLocationInput) => {
      const res = await axios.post("/api/pickup/admin", input);
      return res.data.data as PickupLocation;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pickup", "locations"] });
    },
  });
}

export function useUpdatePickupLocation() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: UpdatePickupLocationInput;
    }) => {
      const res = await axios.patch(`/api/pickup/admin/${id}`, input);
      return res.data.data as PickupLocation;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pickup", "locations"] });
    },
  });
}

export function useDeletePickupLocation() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await axios.delete(`/api/pickup/admin/${id}`);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pickup", "locations"] });
    },
  });
}
