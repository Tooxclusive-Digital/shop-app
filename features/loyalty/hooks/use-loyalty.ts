import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type {
  LoyaltyBalance,
  LoyaltyLedgerEntry,
  LoyaltySettings,
  TopCustomer,
} from "../types/loyalty.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetLoyaltySettings() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  return useQuery({
    queryKey: ["loyalty", "settings"],
    enabled,
    queryFn: async (): Promise<LoyaltySettings | null> => {
      const res = await axios.get("/api/admin/loyalty/settings");
      return res.data.data ?? null;
    },
  });
}

export function useUpsertLoyaltySettings() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: Partial<LoyaltySettings>) => {
      const res = await axios.put("/api/admin/loyalty/settings", dto);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["loyalty", "settings"] });
    },
  });
}

export function useGetTopCustomers() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  return useQuery({
    queryKey: ["loyalty", "top-customers"],
    enabled,
    queryFn: async (): Promise<TopCustomer[]> => {
      const res = await axios.get("/api/admin/loyalty/top-customers");
      return res.data.data ?? [];
    },
  });
}

export function useGetCustomerLoyaltyBalance(customerId: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled() && Boolean(customerId);
  return useQuery({
    queryKey: ["loyalty", "balance", customerId],
    enabled,
    queryFn: async (): Promise<LoyaltyBalance> => {
      const res = await axios.get(
        `/api/admin/loyalty/customers/${customerId}/balance`,
      );
      return res.data.data;
    },
  });
}

export function useGetCustomerLedger(customerId: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled() && Boolean(customerId);
  return useQuery({
    queryKey: ["loyalty", "ledger", customerId],
    enabled,
    queryFn: async (): Promise<LoyaltyLedgerEntry[]> => {
      const res = await axios.get(
        `/api/admin/loyalty/customers/${customerId}/ledger`,
      );
      return res.data.data ?? [];
    },
  });
}

export function useRedeemLoyaltyPoints() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: {
      customerId: string;
      orderId: string;
      points: number;
    }) => {
      try {
        const res = await axios.post("/api/admin/loyalty/redeem", dto);
        return res.data.data as { pointsRedeemed: number; discountMinor: number };
      } catch (err: any) {
        throw new Error(
          err.response?.data?.error?.message ??
            err.response?.data?.message ??
            err.message,
        );
      }
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["loyalty", "balance", vars.customerId] });
      qc.invalidateQueries({ queryKey: ["loyalty", "ledger", vars.customerId] });
      qc.invalidateQueries({ queryKey: ["loyalty", "top-customers"] });
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
    },
  });
}

export function useAdjustLoyaltyPoints(customerId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: { delta: number; note: string }) => {
      const res = await axios.post(
        `/api/admin/loyalty/customers/${customerId}/adjust`,
        dto,
      );
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["loyalty", "balance", customerId] });
      qc.invalidateQueries({ queryKey: ["loyalty", "ledger", customerId] });
      qc.invalidateQueries({ queryKey: ["loyalty", "top-customers"] });
    },
  });
}
