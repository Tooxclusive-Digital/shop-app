import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";

export type ShippingPricingMode = "flat" | "weight";

/** A stored weight band, as admin's: bounds in grams, inclusive; a null
 * max is the "anything heavier" band. */
export type ShippingWeightTier = {
  id: string;
  minWeightGrams: number;
  maxWeightGrams: number | null;
  amount: string | number;
  sortOrder: number;
};

export type ShippingOption = {
  id: string;
  name: string;
  countryCode?: string | null;
  states: string[];
  // The API returns numeric columns as strings.
  price: number | string;
  pricingMode: ShippingPricingMode;
  freeShippingThreshold: string | number | null;
  weightTiers: ShippingWeightTier[];
  isActive: boolean;
  sortOrder: number;
};

/** What the form sends, as admin's ShippingOptionInput. Weight bands go
 * as "up to N kg" (the API works out each lower bound); leaving
 * weightTiers out keeps the stored bands, sending it replaces them. */
export type ShippingOptionInput = {
  name: string;
  countryCode: string | null;
  states: string[];
  price: number;
  pricingMode: ShippingPricingMode;
  weightTiers?: { maxWeightKg: number | null; amount: number }[];
  freeShippingThreshold: number | null;
  isActive?: boolean;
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
    mutationFn: async (body: ShippingOptionInput): Promise<ShippingOption> => {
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
    }: { id: string } & Partial<ShippingOptionInput>): Promise<ShippingOption> => {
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
