// features/pos/hooks/use-pos-variant-search.ts
import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import { useDebounceValue } from "@/shared/hooks/use-debounce";

export type POSVariant = {
  id: string;
  title: string | null;
  sku: string | null;
  barcode: string | null;
  productName: string | null;
  imageUrl: string | null;
  suggestedUnitPrice: number | null;
  available: number;
  label: string;
};

export function usePOSVariantSearch(
  storeId: string | null,
  locationId: string | null,
) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const [search, setSearch] = useState("");

  const debouncedSearch = useDebounceValue(search, 300);

  const { data, isLoading } = useQuery({
    queryKey: ["pos", "variants", storeId, locationId, debouncedSearch],
    enabled: !!session?.backendTokens?.accessToken && !!storeId && !!locationId,
    queryFn: async (): Promise<POSVariant[]> => {
      const res = await axios.get("/api/catalog/products/variants/pos-store", {
        params: {
          storeId,
          locationId,
          search: debouncedSearch || undefined,
          limit: 50,
        },
      });
      return res.data.data ?? res.data;
    },
    staleTime: 30_000, // 30s — stock changes but not that fast
  });

  const handleSetSearch = useCallback((value: string) => {
    setSearch(value);
  }, []);

  return {
    variants: data ?? [],
    isLoading,
    search,
    setSearch: handleSetSearch,
  };
}
