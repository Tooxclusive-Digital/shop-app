import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type {
  PaymentMethodType,
  PaymentProvider,
  StorePaymentMethodRow,
} from "../types/payment-method.type";

const BASE = "/api/payments/admin/stores/payment-methods";

const QK = (storeId?: string | null) => ["payment-methods", storeId];

export function useGetPaymentMethods(storeId?: string | null) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();

  return useQuery({
    queryKey: QK(storeId),
    enabled: !!session?.backendTokens?.accessToken && !!storeId,
    queryFn: async (): Promise<StorePaymentMethodRow[]> => {
      const res = await axios.get(BASE, { params: { storeId } });
      return res.data.data;
    },
  });
}

export function useTogglePaymentMethod() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async (body: {
      method: PaymentMethodType | string;
      provider?: PaymentProvider | string;
      enabled: boolean;
    }): Promise<StorePaymentMethodRow> => {
      const res = await axios.post(`${BASE}/toggle`, {
        storeId: activeStoreId,
        ...body,
      });
      return res.data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QK(activeStoreId) }),
  });
}

export function useUpsertGatewayConfig() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async (body: {
      provider: PaymentProvider | string;
      enabled: boolean;
      config?: Record<string, any>;
    }): Promise<StorePaymentMethodRow> => {
      const res = await axios.post(`${BASE}/gateway`, {
        storeId: activeStoreId,
        ...body,
      });
      return res.data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QK(activeStoreId) }),
  });
}

export function useUpsertBankTransferConfig() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async (body: {
      enabled: boolean;
      config?: Record<string, any>;
    }): Promise<StorePaymentMethodRow> => {
      const res = await axios.post(`${BASE}/bank-transfer`, {
        storeId: activeStoreId,
        ...body,
      });
      return res.data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QK(activeStoreId) }),
  });
}

export function useUpsertWhatsAppConfig() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async (body: {
      enabled: boolean;
      config?: Record<string, any>;
    }): Promise<StorePaymentMethodRow> => {
      const res = await axios.post(`${BASE}/whatsapp`, {
        storeId: activeStoreId,
        ...body,
      });
      return res.data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: QK(activeStoreId) }),
  });
}

/** Defensive error message extraction — this controller has no ResponseInterceptor. */
export function getPaymentMethodErrorMessage(err: any): string {
  return (
    err?.response?.data?.error?.message ??
    err?.response?.data?.message ??
    "Something went wrong"
  );
}
