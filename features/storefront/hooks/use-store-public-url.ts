import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export function useStorePublicUrl(storeId: string | null | undefined) {
  const axios = useAxiosAuth();

  const query = useQuery({
    queryKey: ["stores", storeId, "public-url"],
    enabled: Boolean(storeId),
    staleTime: 60 * 60 * 1000, // 1h — backend caches this for the store's session too
    queryFn: async () => {
      const res = await axios.get(`/api/stores/${storeId}/public-url`);
      return (res.data.data ?? res.data) as { url: string | null };
    },
  });

  return { url: query.data?.url ?? null, isLoading: query.isLoading };
}
