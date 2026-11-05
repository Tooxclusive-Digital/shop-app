import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type { StoreEmailRecipient } from "@/features/notifications/types/notification-preference.type";

const key = (storeId: string) => ["store-email-recipients", storeId];

/**
 * Who gets the store's emails besides the store email itself (admin
 * #105): paid orders, payment proofs, quote and booking requests, and
 * contact form messages. Adding and removing save straight away.
 */
export function useStoreEmailRecipients(storeId: string) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: key(storeId),
    enabled: !!session?.backendTokens?.accessToken && !!storeId,
    queryFn: async () => {
      const res = await axios.get(
        `/api/notifications/stores/${storeId}/recipients`,
      );
      return (res.data.data ?? res.data) as StoreEmailRecipient[];
    },
  });

  const add = useMutation({
    mutationFn: async (input: { userId: string } | { email: string }) => {
      await axios.post(
        `/api/notifications/stores/${storeId}/recipients`,
        input,
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key(storeId) }),
  });

  const remove = useMutation({
    mutationFn: async (recipientId: string) => {
      await axios.delete(
        `/api/notifications/stores/${storeId}/recipients/${recipientId}`,
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key(storeId) }),
  });

  return {
    recipients: query.data ?? [],
    isLoading: query.isLoading,
    add,
    remove,
  };
}
