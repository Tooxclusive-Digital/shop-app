import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type {
  ServiceCategory,
  CreateServiceCategoryPayload,
  UpdateServiceCategoryPayload,
} from "../types/service-category.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useServiceCategories() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: ["booking-service-categories", activeStoreId ?? "none"],
    enabled: enabled && !!activeStoreId,
    queryFn: async (): Promise<ServiceCategory[]> => {
      const res = await axios.get("/api/booking/service-categories", {
        params: { storeId: activeStoreId },
      });
      return res.data?.data ?? res.data;
    },
  });
}

export function useCreateServiceCategory() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateServiceCategoryPayload) => {
      const res = await axios.post("/api/booking/service-categories", payload);
      return res.data?.data ?? res.data;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-service-categories"] }),
  });
}

export function useUpdateServiceCategory(categoryId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateServiceCategoryPayload) => {
      const res = await axios.patch(
        `/api/booking/service-categories/${categoryId}`,
        payload,
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-service-categories"] }),
  });
}

export function useDeleteServiceCategory(categoryId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await axios.delete(
        `/api/booking/service-categories/${categoryId}`,
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-service-categories"] }),
  });
}

// Mirrors admin's hook of the same name exactly — same endpoint, same
// payload shape, same storeId param.
export function useReorderServiceCategories() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();

  const storeKey = activeStoreId ?? "none";
  const canMutate = enabled && !!activeStoreId;

  const mutation = useMutation({
    mutationFn: async (items: { categoryId: string; sortOrder: number }[]) => {
      if (!canMutate) throw new Error("Not authenticated or store not selected");
      const res = await axios.patch(
        "/api/booking/service-categories/reorder",
        { items },
        { params: { storeId: activeStoreId } },
      );
      return res.data;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-service-categories", storeKey] }),
  });

  return { ...mutation, canReorder: canMutate && !mutation.isPending };
}
