import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type {
  CreateColorPayload,
  CreateColorResult,
  ProductColorWithUsage,
  UpdateColorPayload,
} from "../types/color.type";

const KEY = ["product-colors"];

function useHasToken() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

/**
 * The company's colour palette.
 *
 * No storeId anywhere: the palette is company-scoped so that "Bordeaux"
 * means one thing across every store. companyId comes off the JWT.
 */
export function useColors() {
  const axios = useAxiosAuth();
  const hasToken = useHasToken();

  return useQuery<ProductColorWithUsage[]>({
    queryKey: KEY,
    enabled: hasToken,
    queryFn: async () => {
      const res = await axios.get("/api/catalog/product-colors");
      return res.data.data;
    },
    retry: (failureCount, err: unknown) => {
      const code = (err as { response?: { status?: number } })?.response
        ?.status;
      // A permission failure will not resolve itself by asking again.
      if (code === 401 || code === 403) return false;
      return failureCount < 2;
    },
  });
}

export function useCreateColor() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateColorPayload) => {
      const res = await axios.post("/api/catalog/product-colors", payload);
      return res.data.data as CreateColorResult;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useUpdateColor() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      colorId,
      payload,
    }: {
      colorId: string;
      payload: UpdateColorPayload;
    }) => {
      const res = await axios.patch(
        `/api/catalog/product-colors/${colorId}`,
        payload,
      );
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      // A rename shows on every option value using it, so the product
      // lists are stale too.
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useDeleteColor() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (colorId: string) => {
      const res = await axios.delete(`/api/catalog/product-colors/${colorId}`);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

/**
 * Seeding the starter palette.
 *
 * Sent as one request rather than 55: the endpoint skips names that
 * already exist, so a merchant who has added a few of their own does not
 * end up with duplicates.
 */
export function useBulkCreateColors() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (colors: CreateColorPayload[]) => {
      const res = await axios.post("/api/catalog/product-colors/bulk", {
        colors,
      });
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
    },
  });
}
