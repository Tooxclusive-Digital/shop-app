import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type {
  Collection,
  CreateCollectionPayload,
  UpdateCollectionPayload,
} from "../types/collection.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetCollections() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: ["collections", "admin", activeStoreId ?? "all"],
    enabled: enabled && !!activeStoreId,
    queryFn: async (): Promise<Collection[]> => {
      const res = await axios.get("/api/catalog/categories/admin", {
        params: { storeId: activeStoreId },
      });
      return res.data?.data ?? res.data ?? [];
    },
  });
}

export function useCreateCollection() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async (payload: CreateCollectionPayload) => {
      const res = await axios.post("/api/catalog/categories", {
        ...payload,
        storeId: activeStoreId,
      });
      return res.data?.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["collections", "admin"] });
    },
  });
}

export function useDeleteCollection() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (collectionId: string) => {
      const res = await axios.delete(`/api/catalog/categories/${collectionId}`);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["collections", "admin"] });
    },
  });
}

export function useGetCollection(collectionId?: string) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: ["collections", "detail", collectionId],
    enabled: enabled && !!collectionId && !!activeStoreId,
    queryFn: async (): Promise<Collection & { products?: any[] }> => {
      const res = await axios.get(
        `/api/catalog/categories/${collectionId}/products/admin`,
        { params: { storeId: activeStoreId, limit: 50, offset: 0 } },
      );
      const payload = res.data?.data ?? res.data;
      return {
        ...payload.category,
        products: payload.products ?? [],
        productsTotal: payload.total ?? 0,
      };
    },
  });
}

export function useUpdateCollection(collectionId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateCollectionPayload) => {
      const res = await axios.patch(
        `/api/catalog/categories/${collectionId}`,
        payload,
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["collections"] });
    },
  });
}
