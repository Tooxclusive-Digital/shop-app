import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type { ProductVariant } from "../types/product.type";
import { isVideoMime } from "../config/media-limits";

export type ProductGalleryImage = {
  id: string;
  url: string;
  altText: string | null;
  position: number;
};

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

/** The product's saved photo gallery — variants pick from here instead of
 * uploading their own, matching the admin web picker/bulk-assign model. */
export function useGetProductGallery(productId: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["product-gallery", productId],
    enabled: enabled && Boolean(productId),
    queryFn: async () => {
      const res = await axios.get(
        `/api/product-images/products/${productId}`,
      );
      // The product's video lives in the same list; it can't be a
      // variant's photo, so the pickers never see it.
      const rows = (res.data.data ?? res.data) as (ProductGalleryImage & {
        mimeType?: string | null;
      })[];
      return rows.filter((img) => !isVideoMime(img.mimeType));
    },
  });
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
      // Stock/price on a variant changes what the product list row and
      // single-product detail show (stock badge, price range) — without
      // this the list kept showing stale numbers until a manual refresh.
      qc.invalidateQueries({ queryKey: ["product", productId] });
      qc.invalidateQueries({ queryKey: ["products"] });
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
      qc.invalidateQueries({ queryKey: ["product", productId] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

/** Apply one gallery photo to every variant matching a colour value in one
 * action — same endpoint the admin web "Assign Photo to Colour" dialog
 * uses. */
export function useBulkAssignImage(productId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { imageId: string; optionValue: string }) => {
      const res = await axios.post(
        `/api/catalog/products/${productId}/variants/bulk-assign-image`,
        payload,
      );
      return (res.data.data ?? res.data) as { updatedCount: number };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-variants", productId] });
      qc.invalidateQueries({ queryKey: ["product", productId] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}
