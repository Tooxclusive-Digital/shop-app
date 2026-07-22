import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type {
  BundleListRow,
  BundleEdit,
  BundleComponentsResponse,
  CreateBundlePayload,
  UpdateBundleMetadataPayload,
  UpdateBundleComponentsPayload,
} from "../types/bundle.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export type GetBundlesParams = {
  storeId?: string | null;
  search?: string;
  limit?: number;
  offset?: number;
};

export function useGetBundles(
  storeId?: string | null,
  search?: string,
  params: Omit<GetBundlesParams, "storeId" | "search"> = {},
) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["bundles", storeId, search, params],
    enabled,
    queryFn: async () => {
      const res = await axios.get("/api/catalog/products/admin", {
        params: {
          storeId: storeId || undefined,
          productType: "bundle",
          search: search?.trim() || undefined,
          limit: params.limit ?? 50,
          offset: params.offset ?? 0,
        },
      });
      const payload = res.data.data ?? res.data;
      return {
        rows: (payload.items ?? payload.rows ?? []) as BundleListRow[],
        total: Number(payload.total ?? 0),
      };
    },
  });
}

export function useGetBundle(id: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["bundle", id],
    enabled: enabled && Boolean(id),
    queryFn: async () => {
      const res = await axios.get(`/api/catalog/products/${id}/edit`);
      return (res.data.data ?? res.data) as BundleEdit;
    },
  });
}

export function useGetBundleComponents(id: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["bundle-components", id],
    enabled: enabled && Boolean(id),
    queryFn: async () => {
      const res = await axios.get(
        `/api/catalog/products/${id}/bundle-components`,
      );
      return (res.data.data ?? res.data) as BundleComponentsResponse;
    },
  });
}

export function useCreateBundle() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateBundlePayload) => {
      const res = await axios.post("/api/catalog/products", payload);
      return (res.data.data ?? res.data) as BundleEdit & { id: string };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bundles"] });
    },
  });
}

export function useUpdateBundleMetadata() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateBundleMetadataPayload;
    }) => {
      const res = await axios.patch(`/api/catalog/products/${id}`, payload);
      return (res.data.data ?? res.data) as BundleEdit;
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["bundle", variables.id] });
      qc.invalidateQueries({ queryKey: ["bundles"] });
    },
  });
}

export function useUpdateBundleComponents() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateBundleComponentsPayload;
    }) => {
      const res = await axios.patch(
        `/api/catalog/products/${id}/bundle-components`,
        payload,
      );
      return (res.data.data ?? res.data) as BundleComponentsResponse;
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["bundle-components", variables.id] });
      qc.invalidateQueries({ queryKey: ["bundles"] });
    },
  });
}

export function useDeleteBundle() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await axios.delete(`/api/catalog/products/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bundles"] });
    },
  });
}
