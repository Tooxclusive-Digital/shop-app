import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type {
  CreateDiscountCodePayload,
  DiscountCode,
  DiscountStatusFilter,
  UpdateDiscountCodePayload,
} from "../types/discount.type";

const QK = (storeId?: string | null, status?: DiscountStatusFilter) => [
  "discounts",
  storeId,
  status ?? "all",
];

export function useGetDiscountCodes(
  storeId?: string | null,
  status?: DiscountStatusFilter,
) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();

  return useQuery({
    queryKey: QK(storeId, status),
    enabled: !!session?.backendTokens?.accessToken && !!storeId,
    queryFn: async (): Promise<DiscountCode[]> => {
      const res = await axios.get("/api/discounts", {
        params: {
          storeId,
          ...(status && status !== "all" ? { status } : {}),
        },
      });
      return res.data.data;
    },
  });
}

export function useCreateDiscountCode() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (
      body: Omit<CreateDiscountCodePayload, "storeId">,
    ): Promise<DiscountCode> => {
      const res = await axios.post("/api/discounts", {
        ...body,
        storeId: activeStoreId,
      });
      return res.data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["discounts"] }),
  });
}

export function useUpdateDiscountCode() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...body
    }: { id: string } & UpdateDiscountCodePayload): Promise<DiscountCode> => {
      const res = await axios.patch(`/api/discounts/${id}`, body, {
        params: { storeId: activeStoreId },
      });
      return res.data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["discounts"] }),
  });
}

export function useDeleteDiscountCode() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await axios.delete(`/api/discounts/${id}`, {
        params: { storeId: activeStoreId },
      });
      return res.data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["discounts"] }),
  });
}
