import {
  useMutation,
  useQuery,
  useInfiniteQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type {
  AdminCustomerRow,
  CustomerDetail,
} from "../types/admin-customer.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

const CUSTOMERS_PAGE_SIZE = 50;

export type CustomerListType = "all" | "customer" | "subscriber";

/**
 * Server-paged people list: 50 rows per page with the tab filter applied
 * by the backend (`type`), fetched incrementally on scroll — instead of
 * one 500-row fetch filtered client-side.
 */
export function useInfiniteCustomers(params: {
  storeId?: string | null;
  search?: string;
  type?: CustomerListType;
}) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useInfiniteQuery({
    queryKey: ["admin", "customers", "infinite", params],
    enabled: enabled && !!params.storeId,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const sp = new URLSearchParams();
      if (params.storeId) sp.set("storeId", params.storeId);
      if (params.search) sp.set("search", params.search);
      if (params.type) sp.set("type", params.type);
      sp.set("limit", String(CUSTOMERS_PAGE_SIZE));
      sp.set("offset", String(pageParam));

      const res = await axios.get(`/api/admin/customers?${sp.toString()}`);
      const raw = res.data?.data;
      const rows = (Array.isArray(raw) ? raw : (raw?.rows ?? [])) as AdminCustomerRow[];
      return { rows, offset: pageParam as number };
    },
    getNextPageParam: (lastPage) =>
      lastPage.rows.length === CUSTOMERS_PAGE_SIZE
        ? lastPage.offset + CUSTOMERS_PAGE_SIZE
        : undefined,
  });
}

/**
 * Tab badge counts from the aggregate endpoint — one request instead of
 * counting a fully-loaded list client-side.
 */
export function useCustomerCounts(params: {
  storeId?: string | null;
  search?: string;
}) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  const query = useQuery({
    queryKey: ["admin", "customers", "status-counts", params],
    enabled: enabled && !!params.storeId,
    staleTime: 10_000,
    queryFn: async (): Promise<{
      all: number;
      customers: number;
      subscribers: number;
    }> => {
      const sp = new URLSearchParams();
      if (params.storeId) sp.set("storeId", params.storeId);
      if (params.search) sp.set("search", params.search);
      const res = await axios.get(
        `/api/admin/customers/status-counts?${sp.toString()}`,
      );
      return res.data?.data ?? res.data;
    },
  });

  return {
    all: query.data?.all ?? 0,
    customers: query.data?.customers ?? 0,
    subscribers: query.data?.subscribers ?? 0,
  };
}

export function useGetCustomerDetail(customerId?: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["customers", "detail", customerId],
    enabled: enabled && !!customerId,
    queryFn: async (): Promise<CustomerDetail> => {
      const res = await axios.get(`/api/admin/customers/${customerId}`);
      return res.data?.data as CustomerDetail;
    },
  });
}

export function useCreateCustomer() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      email: string;
      displayName?: string;
      companyName?: string;
      taxId?: string;
      firstName?: string;
      lastName?: string;
      phone?: string;
      marketingOptIn?: boolean;
      storeId?: string | null;
      /** Saved with the customer in one request. line1, city and country
       * are required by the backend once an address is present at all —
       * omit the whole object to create the customer alone. */
      address?: {
        label?: string;
        addressee?: string;
        companyName?: string;
        firstName?: string;
        lastName?: string;
        line1: string;
        line2?: string;
        city: string;
        state?: string;
        postalCode?: string;
        country: string;
        phone?: string;
        isDefaultShipping?: boolean;
        isDefaultBilling?: boolean;
      };
    }) => {
      const res = await axios.post("/api/admin/customers/register", payload);
      return res.data?.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "customers"] });
    },
  });
}

export function useUpdateCustomer(customerId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    // "" clears an optional field (admin #96).
    mutationFn: async (payload: {
      displayName?: string;
      companyName?: string;
      firstName?: string;
      lastName?: string;
      billingEmail?: string;
      phone?: string;
      taxId?: string;
      marketingOptIn?: boolean;
      isActive?: boolean;
    }) => {
      const res = await axios.patch(
        `/api/admin/customers/${customerId}`,
        payload,
      );
      return res.data?.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers", "detail", customerId] });
      qc.invalidateQueries({ queryKey: ["admin", "customers"] });
    },
  });
}

export function useCreateCustomerAddress(customerId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: any) => {
      const res = await axios.post(
        `/api/admin/customers/${customerId}/addresses`,
        payload,
      );
      return res.data?.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers", "detail", customerId] });
    },
  });
}

export function useUpdateCustomerAddress(
  customerId: string,
  addressId?: string,
) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: any) => {
      const res = await axios.patch(
        `/api/admin/customers/${customerId}/addresses/${addressId}`,
        payload,
      );
      return res.data?.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers", "detail", customerId] });
    },
  });
}
