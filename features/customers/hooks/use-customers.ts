import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

export function useGetCustomers(params: {
  storeId?: string | null;
  search?: string;
  limit?: number;
  offset?: number;
  includeInactive?: boolean;
}) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["admin", "customers", params.storeId, params],
    enabled: enabled && !!params.storeId,
    queryFn: async (): Promise<{ rows: AdminCustomerRow[]; count: number }> => {
      const sp = new URLSearchParams();
      if (params.storeId) sp.set("storeId", params.storeId);
      if (params.search) sp.set("search", params.search);
      if (typeof params.includeInactive === "boolean")
        sp.set("includeInactive", String(params.includeInactive));
      sp.set("limit", String(params.limit ?? 50));
      sp.set("offset", String(params.offset ?? 0));

      const res = await axios.get(`/api/admin/customers?${sp.toString()}`);
      const raw = res.data.data;
      const rows = Array.isArray(raw) ? raw : (raw?.rows ?? []);
      return { rows, count: raw?.count ?? rows.length };
    },
  });
}

export function useGetCustomerDetail(customerId?: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["customers", "detail", customerId],
    enabled: enabled && !!customerId,
    queryFn: async (): Promise<CustomerDetail> => {
      const res = await axios.get(`/api/admin/customers/${customerId}`);
      return res.data.data as CustomerDetail;
    },
  });
}

export function useCreateCustomer() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      email: string;
      firstName?: string;
      lastName?: string;
      phone?: string;
      marketingOptIn?: boolean;
      storeId?: string | null;
    }) => {
      const res = await axios.post("/api/admin/customers/register", payload);
      return res.data.data;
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
    mutationFn: async (payload: {
      firstName?: string;
      lastName?: string;
      phone?: string;
      marketingOptIn?: boolean;
      isActive?: boolean;
    }) => {
      const res = await axios.patch(
        `/api/admin/customers/${customerId}`,
        payload,
      );
      return res.data.data;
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
      return res.data.data;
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
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers", "detail", customerId] });
    },
  });
}
