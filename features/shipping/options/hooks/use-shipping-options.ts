import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";

export type ShippingOption = {
  id: string;
  name: string;
  states: string[];
  area?: string;
  price: number;
  isActive: boolean;
  sortOrder: number;
};

const QK = (storeId?: string | null) => ["shipping", "options", storeId];

export function useGetShippingOptions() {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: QK(activeStoreId),
    enabled: !!session?.backendTokens?.accessToken && !!activeStoreId,
    queryFn: async (): Promise<ShippingOption[]> => {
      const res = await axios.get("/api/shipping/options", {
        params: { storeId: activeStoreId },
      });
      return res.data.data;
    },
  });
}

export function useCreateShippingOption() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (
      body: Omit<ShippingOption, "id" | "sortOrder">,
    ): Promise<ShippingOption> => {
      const res = await axios.post("/api/shipping/options", {
        ...body,
        storeId: activeStoreId,
      });
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["shipping", "options"] });
      // Shipping setup is an onboarding task — invalidate so the
      // checklist reflects create/update/delete/toggle immediately
      // instead of its 30s staleTime.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

export function useUpdateShippingOption() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...body
    }: { id: string } & Partial<Omit<ShippingOption, "id">>): Promise<ShippingOption> => {
      const res = await axios.put(`/api/shipping/options/${id}`, body);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["shipping", "options"] });
      // Shipping setup is an onboarding task — invalidate so the
      // checklist reflects create/update/delete/toggle immediately
      // instead of its 30s staleTime.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

export function useDeleteShippingOption() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      await axios.delete(`/api/shipping/options/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["shipping", "options"] });
      // Shipping setup is an onboarding task — invalidate so the
      // checklist reflects create/update/delete/toggle immediately
      // instead of its 30s staleTime.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

export function useToggleShippingOption() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<ShippingOption> => {
      const res = await axios.patch(`/api/shipping/options/${id}/toggle`);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["shipping", "options"] });
      // Shipping setup is an onboarding task — invalidate so the
      // checklist reflects create/update/delete/toggle immediately
      // instead of its 30s staleTime.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}
