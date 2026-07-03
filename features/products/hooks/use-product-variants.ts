import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type { ProductVariant } from "../types/product.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetProductVariants(productId: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["product-variants", productId],
    enabled: enabled && Boolean(productId),
    queryFn: async () => {
      const res = await axios.get(
        `/api/catalog/products/${productId}/variants`,
      );
      return (res.data.data ?? res.data) as ProductVariant[];
    },
  });
}

export function useUpdateVariant(productId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      variantId,
      payload,
    }: {
      variantId: string;
      payload: any;
    }) => {
      const res = await axios.patch(
        `/api/catalog/variants/${variantId}`,
        payload,
      );
      return res.data.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-variants", productId] });
    },
  });
}

export function useDeleteVariant(productId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (variantId: string) => {
      await axios.delete(`/api/catalog/variants/${variantId}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-variants", productId] });
    },
  });
}
