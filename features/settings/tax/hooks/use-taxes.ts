import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type {
  Tax,
  CreateTaxPayload,
  UpdateTaxPayload,
  TaxActiveFilter,
} from "../types/tax.type";

const QK = (storeId?: string | null, activeFilter?: TaxActiveFilter) => [
  "taxes",
  storeId,
  activeFilter ?? "all",
];

export function useGetTaxes(storeId?: string | null, activeFilter?: TaxActiveFilter) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();

  return useQuery({
    queryKey: QK(storeId, activeFilter),
    enabled: !!session?.backendTokens?.accessToken && !!storeId,
    queryFn: async (): Promise<Tax[]> => {
      const res = await axios.get("/api/taxes", {
        params: {
          storeId,
          ...(activeFilter && activeFilter !== "all"
            ? { active: activeFilter === "active" }
            : {}),
        },
      });
      return res.data.data;
    },
  });
}

export function useCreateTax() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (body: Omit<CreateTaxPayload, "storeId">): Promise<Tax> => {
      const res = await axios.post("/api/taxes", {
        ...body,
        storeId: activeStoreId,
      });
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["taxes"] });
      // "tax_review" onboarding task — invalidate so the checklist
      // reflects any tax action immediately instead of its 30s staleTime.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

export function useUpdateTax() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...body
    }: { id: string } & UpdateTaxPayload): Promise<Tax> => {
      const res = await axios.patch(`/api/taxes/${id}`, body);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["taxes"] });
      // "tax_review" onboarding task — invalidate so the checklist
      // reflects any tax action immediately instead of its 30s staleTime.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

export function useDeactivateTax() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<Tax> => {
      const res = await axios.delete(`/api/taxes/${id}`);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["taxes"] });
      // "tax_review" onboarding task — invalidate so the checklist
      // reflects any tax action immediately instead of its 30s staleTime.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

export function useSetDefaultTax() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<Tax> => {
      const res = await axios.post(`/api/taxes/${id}/default`);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["taxes"] });
      // "tax_review" onboarding task — invalidate so the checklist
      // reflects any tax action immediately instead of its 30s staleTime.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}
