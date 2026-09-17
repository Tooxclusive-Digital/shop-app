import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";

const BASE = "/api/payments/admin/stores/paystack-subaccount";

export type PaystackSubaccountStatus = {
  /** 'keys' means this merchant is on Enterprise and supplies their own
   * Paystack credentials; 'subaccount' means they settle through ours. */
  model: "subaccount" | "keys";
  /** True only once Paystack can actually settle — a payout account flagged
   * without a subaccount behind it cannot take a card. */
  connected: boolean;
  /** The bank account Paystack settles to, or null if none chosen. */
  payoutAccountId: string | null;
  subaccountCode: string | null;
  percentageCharge: number | null;
  /** Paystack holds a new or newly-changed subaccount's first payout until
   * it verifies the account. Charges keep succeeding throughout, so this
   * needs saying plainly or a merchant thinks their money vanished. */
  payoutHoldLikely: boolean;
  readyForCheckout: boolean;
};

export function usePaystackSubaccountStatus() {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: ["paystack-subaccount", "status", activeStoreId],
    enabled: Boolean(session?.backendTokens?.accessToken) && !!activeStoreId,
    queryFn: async (): Promise<PaystackSubaccountStatus> => {
      const res = await axios.get(`${BASE}/status`, {
        params: { storeId: activeStoreId },
      });
      return res.data?.data ?? res.data;
    },
  });
}
