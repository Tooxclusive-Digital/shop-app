import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { useInventoryPermissions } from "@/features/inventory/hooks/use-inventory-permissions";
import type {
  TransferDetail,
  TransferListItem,
} from "../types/transfer.type";
import {
  transferAbilities,
  type TransferStep,
} from "../lib/transfer-steps";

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
 * One transfer: its lines with what was sent, received and settled, who
 * did each step, and its activity. Keyed under "inventory", "transfers" so
 * every step refreshes it.
 */
export function useTransfer(transferId: string | undefined) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["inventory", "transfers", "detail", transferId],
    enabled: enabled && !!transferId,
    queryFn: async (): Promise<TransferDetail> => {
      const res = await axios.get(`/api/inventory/transfers/${transferId}`);
      return (res.data.data ?? res.data) as TransferDetail;
    },
  });
}

/**
 * Where the person works, and what their role lets them do, applied to a
 * transfer: which steps to offer. The backend checks the same.
 */
export function useTransferAbilities(
  transfer: Parameters<typeof transferAbilities>[0],
) {
  const { permissions } = useAuthPermissions();
  const perms = useInventoryPermissions(permissions);
  const { allLocations, storeLocations } = useStoreScope();
  const me = useAuthStore((s) => s.session?.user?.id ?? null);
  const worksAt = (id: string) =>
    allLocations || storeLocations.some((l) => l.id === id);
  return transferAbilities(transfer, {
    perms: {
      canCreate: perms.canCreateTransfer,
      canDispatch: perms.canDispatchTransfer,
      canReceive: perms.canReceiveTransfer,
      canResolve: perms.canResolveTransfer,
    },
    worksAt,
    allLocations,
    me,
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

/** A Sales Lead asking for stock for a location they work at. */
export function useRequestTransfer() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Omit<CreateTransferPayload, "reference">) => {
      const res = await axios.post("/api/inventory/transfers/requests", payload);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory", "transfers"] });
    },
  });
}

/**
 * Runs one of a transfer's steps (POST /inventory/transfers/:id/<step>)
 * and refreshes everything stock shows. Fails with the backend's message.
 */
export function useRunTransferStep(transferId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      step,
      body = {},
    }: {
      step: TransferStep;
      body?: object;
    }) => {
      try {
        const res = await axios.post(
          `/api/inventory/transfers/${transferId}/${step}`,
          body,
        );
        return (res.data.data ?? res.data) as TransferDetail;
      } catch (e) {
        throw new Error(
          getApiErrorMessage(e) ?? "That didn't go through. Try again.",
        );
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory"] });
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
