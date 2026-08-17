import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export type StoreItem = {
  id: string;
  name: string;
  imageUrl?: string | null;
  imageAltText?: string | null;
  defaultCurrency?: string | null;
};

export function useStores() {
  const { session } = useAuthStore();
  const axios = useAxiosAuth();

  const { data: stores = [], isLoading } = useQuery<StoreItem[]>({
    queryKey: ["stores"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const res = await axios.get("/api/stores/accessible-stores");
      return res.data?.data ?? res.data ?? [];
    },
  });

  return { stores, isLoading };
}
