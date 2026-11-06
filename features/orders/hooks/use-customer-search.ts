import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useDebounceValue } from "@/shared/hooks/use-debounce";

export type CustomerSearchRow = {
  id: string;
  email: string;
  /** Printed on invoices and quotes (admin #96). */
  displayName?: string | null;
  companyName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
};

export function useCustomerSearch(storeId?: string | null) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounceValue(search, 400);

  const query = useQuery<CustomerSearchRow[]>({
    queryKey: ["admin", "customers", storeId, debouncedSearch],
    enabled: !!storeId && !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (storeId) params.set("storeId", storeId);
      if (debouncedSearch) params.set("search", debouncedSearch);
      params.set("limit", "30");
      params.set("offset", "0");

      const res = await axios.get(`/api/admin/customers?${params.toString()}`);

      // Response is { status, data: { rows: [...], rowCount: N } }
      const raw = res.data.data?.rows ?? res.data.data ?? res.data ?? [];
      return raw as CustomerSearchRow[];
    },
  });

  return { ...query, search, setSearch };
}
