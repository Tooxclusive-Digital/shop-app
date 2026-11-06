import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type { Product, ProductListRow, ProductStatus } from "../types/product.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export type ProductSortParam =
  | "newest"
  | "oldest"
  | "name_asc"
  | "name_desc"
  | "stock_desc"
  | "stock_asc";

export type GetProductsParams = {
  storeId?: string | null;
  search?: string;
  status?: string;
  sort?: ProductSortParam;
  /** A collection; the backend includes its sub-collections (admin #130). */
  categoryId?: string;
  /** Count stock at this location (the person's working location),
   * not the online-fulfilment ones (backend #211). */
  locationId?: string | null;
  limit?: number;
  offset?: number;
};

export function useGetProducts(params: GetProductsParams = {}) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["products", params],
    enabled,
    queryFn: async () => {
      const res = await axios.get("/api/catalog/products/admin", {
        params: {
          storeId: params.storeId || undefined,
          search: params.search?.trim() || undefined,
          status: params.status || undefined,
          categoryId: params.categoryId || undefined,
          limit: params.limit ?? 50,
          offset: params.offset ?? 0,
        },
      });
      const payload = res.data.data ?? res.data;
      return {
        rows: (payload.items ?? payload.rows ?? []) as ProductListRow[],
        total: Number(payload.total ?? 0),
      };
    },
  });
}

const PRODUCTS_PAGE_SIZE = 50;

/**
 * Server-paged product list: 50 rows per page, sorted by the backend, with
 * the next page fetched on scroll — instead of one 500-row fetch sorted
 * client-side.
 */
export function useInfiniteProducts(
  params: Omit<GetProductsParams, "limit" | "offset"> = {},
) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useInfiniteQuery({
    queryKey: ["products", "infinite", params],
    enabled,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const res = await axios.get("/api/catalog/products/admin", {
        params: {
          storeId: params.storeId || undefined,
          search: params.search?.trim() || undefined,
          status: params.status || undefined,
          categoryId: params.categoryId || undefined,
          sort: params.sort || undefined,
          locationId: params.locationId || undefined,
          limit: PRODUCTS_PAGE_SIZE,
          offset: pageParam,
        },
      });
      const payload = res.data.data ?? res.data;
      return {
        rows: (payload.items ?? payload.rows ?? []) as ProductListRow[],
        total: Number(payload.total ?? 0),
        offset: pageParam as number,
      };
    },
    getNextPageParam: (lastPage) => {
      const nextOffset = lastPage.offset + PRODUCTS_PAGE_SIZE;
      return nextOffset < lastPage.total ? nextOffset : undefined;
    },
  });
}

export function useGetProduct(id: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["product", id],
    enabled: enabled && Boolean(id),
    queryFn: async () => {
      const res = await axios.get(`/api/catalog/products/${id}/edit`);
      return (res.data.data ?? res.data) as Product;
    },
  });
}

export function useCreateProduct() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      name: string;
      slug: string;
      status: ProductStatus;
      productType: "simple" | "variable";
      storeId?: string | null;
      description?: string | null;
    }) => {
      const res = await axios.post("/api/catalog/products", payload);
      return (res.data.data ?? res.data) as Product;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      // "products_added" onboarding task is keyed off having at least one
      // product — invalidate here (create/delete only, not plain edits
      // below) so the checklist updates immediately instead of its 30s
      // staleTime.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

export function useUpdateProduct(id: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<Product> & { images?: any[]; storeId?: string | null }) => {
      const res = await axios.patch(`/api/catalog/products/${id}`, payload);
      return (res.data.data ?? res.data) as Product;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product", id] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useDeleteProduct() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await axios.delete(`/api/catalog/products/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

// UpdateProductDto requires storeId + name on every PATCH (not a true
// partial-update DTO) — a channels-only body fails validation, so the
// caller must pass the product's current storeId/name along with it.
export function useUpdateProductChannels(id: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      storeId: string;
      name: string;
      channels: ("storefront" | "pos")[];
    }) => {
      const res = await axios.patch(`/api/catalog/products/${id}`, params);
      return (res.data.data ?? res.data) as Product;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product", id] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}
