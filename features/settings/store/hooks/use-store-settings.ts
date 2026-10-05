import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";

/** A store as GET /api/stores/:id returns it — the fields this screen uses. */
export type StoreDetails = {
  id: string;
  name: string;
  slug: string;
  storeEmail: string | null;
  defaultCurrency: string;
  defaultLocale: string;
  isActive: boolean;
  supportedCurrencies: string[] | null;
  imageUrl: string | null;
};

export type UpdateStorePayload = {
  name?: string;
  storeEmail?: string;
  defaultLocale?: string;
  isActive?: boolean;
  supportedCurrencies?: string[];
  base64Image?: string | null;
  removeImage?: boolean;
};

export function useStoreDetails(storeId: string | null) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();

  return useQuery({
    queryKey: ["store", storeId],
    enabled: !!storeId && !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const res = await axios.get(`/api/stores/${storeId}`);
      return (res.data?.data ?? res.data) as StoreDetails;
    },
  });
}

export function useUpdateStore(storeId: string | null) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateStorePayload) => {
      const res = await axios.patch(`/api/stores/${storeId}`, payload);
      return (res.data?.data ?? res.data) as StoreDetails;
    },
    onSuccess: () => {
      // The store switcher and anything priced from the store list too.
      qc.invalidateQueries({ queryKey: ["store", storeId] });
      qc.invalidateQueries({ queryKey: ["stores"] });
    },
  });
}
