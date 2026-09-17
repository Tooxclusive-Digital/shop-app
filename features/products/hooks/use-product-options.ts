import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type { ProductOption } from "../types/product.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetProductOptions(productId: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["product-options", productId],
    enabled: enabled && Boolean(productId),
    queryFn: async () => {
      const res = await axios.get(`/api/catalog/products/${productId}/options`);
      return (res.data.data ?? res.data) as ProductOption[];
    },
  });
}

export function useCreateOption(productId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { name: string; position?: number }) => {
      const res = await axios.post(
        `/api/catalog/products/${productId}/options`,
        payload,
      );
      return res.data.data ?? res.data;
    },
    // Variants too: an option change can add, remove or rename the rows
    // the variants list shows, and leaving it stale means a merchant is
    // looking at rows that no longer match the options above them.
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-options", productId] });
      qc.invalidateQueries({ queryKey: ["product-variants", productId] });
    },
  });
}

export function useCreateOptionValue(productId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { optionId: string; value: string }) => {
      const res = await axios.post(
        `/api/catalog/options/${payload.optionId}/values`,
        { value: payload.value },
      );
      return res.data.data ?? res.data;
    },
    // Variants too: an option change can add, remove or rename the rows
    // the variants list shows, and leaving it stale means a merchant is
    // looking at rows that no longer match the options above them.
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-options", productId] });
      qc.invalidateQueries({ queryKey: ["product-variants", productId] });
    },
  });
}

export function useDeleteOption(productId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (optionId: string) => {
      await axios.delete(`/api/catalog/options/${optionId}`);
    },
    // Variants too: an option change can add, remove or rename the rows
    // the variants list shows, and leaving it stale means a merchant is
    // looking at rows that no longer match the options above them.
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-options", productId] });
      qc.invalidateQueries({ queryKey: ["product-variants", productId] });
    },
  });
}

export function useDeleteOptionValue(productId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (valueId: string) => {
      await axios.delete(`/api/catalog/option-values/${valueId}`);
    },
    // Variants too: an option change can add, remove or rename the rows
    // the variants list shows, and leaving it stale means a merchant is
    // looking at rows that no longer match the options above them.
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-options", productId] });
      qc.invalidateQueries({ queryKey: ["product-variants", productId] });
    },
  });
}

export function useGenerateVariants(productId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await axios.post(
        `/api/catalog/products/${productId}/variants/generate`,
      );
      return res.data.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-variants", productId] });
      qc.invalidateQueries({ queryKey: ["product-options", productId] });
    },
  });
}
