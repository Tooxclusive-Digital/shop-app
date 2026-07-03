import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { AbandonedCart } from "../types/abandoned-cart.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetAbandonedCarts(params: {
  storeId?: string | null;
  limit?: number;
  offset?: number;
}) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: [
      "abandoned-carts",
      "list",
      params.storeId ?? "all",
      params.limit ?? 100,
      params.offset ?? 0,
    ],
    enabled,
    queryFn: async (): Promise<AbandonedCart[]> => {
      const res = await axios.get("/api/admin/abandoned-carts", { params });
      return res.data.data;
    },
  });
}

export function useSendCartRecovery() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (cartId: string) => {
      const res = await axios.post(`/api/admin/abandoned-carts/${cartId}/send-recovery`);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["abandoned-carts"] });
    },
  });
}
