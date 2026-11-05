import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import {
  searchStoreVariantsApi,
  type VariantSearchRow,
} from "../api/search-variants.api";

export function useVariantSearch(
  storeId?: string | null,
  requireStock?: boolean,
  /** Stock at this location rather than across the store (e.g. an
   * order's fulfilment location). */
  locationId?: string | null,
) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const [search, setSearch] = useState("");

  // Debounce 400ms so we don't fire on every keystroke
  const debouncedSearch = useDebounceValue(search, 400);

  const query = useQuery<VariantSearchRow[]>({
    queryKey: [
      "variants",
      "store",
      storeId,
      "location",
      locationId ?? null,
      "search",
      debouncedSearch,
      requireStock,
    ],
    enabled: !!storeId && !!session?.backendTokens?.accessToken,
    queryFn: () =>
      searchStoreVariantsApi(axios, {
        storeId: storeId!,
        locationId: locationId ?? undefined,
        search: debouncedSearch,
        limit: 500,
        requireStock,
      }),
  });

  const options = useMemo(
    () =>
      (query.data ?? []).map((v) => ({
        id: v.id,
        title: v.title,
        sku: v.sku ?? null,
        productName: v.productName ?? null,
        suggestedUnitPrice: v.suggestedUnitPrice ?? null,
        imageUrl: v.imageUrl ?? null,
        available: v.available ?? 0,
      })),
    [query.data],
  );

  return { ...query, search, setSearch, options };
}
