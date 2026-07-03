import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type { Product, ProductListRow, ProductStatus } from "../types/product.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export type GetProductsParams = {
  storeId?: string | null;
  search?: string;
  status?: string;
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
    },
  });
}

export function useUpdateProductStatus(id: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (status: ProductStatus) => {
      const res = await axios.patch(`/api/catalog/products/${id}`, { status });
      return (res.data.data ?? res.data) as Product;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product", id] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}
