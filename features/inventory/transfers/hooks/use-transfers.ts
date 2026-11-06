import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type {
  TransferActivity,
  TransferListItem,
  TransferStatus,
} from "../types/transfer.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useListTransfers() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: ["inventory", "transfers", "list", activeStoreId],
    enabled: enabled && !!activeStoreId,
    queryFn: async (): Promise<TransferListItem[]> => {
      const res = await axios.get(
        `/api/inventory/transfers/store/${activeStoreId}`,
      );
      return res.data.data as TransferListItem[];
    },
  });
}

/**
 * One transfer's audit trail, from its detail endpoint (admin #158). The
 * rest of the screen still reads the list row. Keyed under "inventory",
 * "transfers" so a status or items change refreshes it too.
 */
export function useTransferActivity(transferId: string) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["inventory", "transfers", "detail", transferId],
    enabled: enabled && !!transferId,
    queryFn: async (): Promise<TransferActivity[]> => {
      const res = await axios.get(`/api/inventory/transfers/${transferId}`);
      return ((res.data.data ?? res.data)?.activity ??
        []) as TransferActivity[];
    },
  });
}

export type CreateTransferPayload = {
  fromLocationId: string;
  toLocationId: string;
  reference?: string;
  notes?: string;
  items: { productVariantId: string; quantity: number }[];
};

export function useCreateTransfer() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateTransferPayload) => {
      const res = await axios.post("/api/inventory/transfers", payload);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory", "transfers"] });
      qc.invalidateQueries({ queryKey: ["inventory", "overview"] });
    },
  });
}

export function useUpdateTransferStatus(transferId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { status: TransferStatus; notes?: string }) => {
      const res = await axios.patch(
        `/api/inventory/transfers/${transferId}/status`,
        payload,
      );
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory", "transfers"] });
      qc.invalidateQueries({ queryKey: ["inventory", "overview"] });
    },
  });
}

/**
 * Replacing a draft transfer's items.
 *
 * The endpoint takes the whole list, not a delta — what is sent becomes
 * what the transfer holds — so the caller submits every line it wants
 * kept, including untouched ones.
 *
 * A stock shortage comes back as a 4xx with an `errors` array rather than
 * a message, so the caller can point at the offending lines instead of
 * showing one sentence about a list.
 */
export function useUpdateTransferItems(transferId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      items: { productVariantId: string; quantity: number }[];
    }) => {
      const res = await axios.patch(
        `/api/inventory/transfers/${transferId}/items`,
        payload,
      );
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory", "transfers"] });
      qc.invalidateQueries({ queryKey: ["inventory", "overview"] });
    },
  });
}
