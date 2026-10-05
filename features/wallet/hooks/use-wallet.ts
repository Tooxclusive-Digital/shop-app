import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { DateRange } from "../config/wallet-range";
import type {
  PayoutDetail,
  PayoutList,
  PendingPayout,
  WalletOverview,
} from "../types/wallet.type";

// Payout reads reach Paystack, so a 4xx (no access, not found) is final;
// anything else gets one retry. Same rule as admin's payouts hooks.
function retryOnce(failureCount: number, err: any) {
  const status = err?.response?.status as number | undefined;
  if (status && status >= 400 && status < 500) return false;
  return failureCount < 1;
}

/** Paystack's payouts in the range (Local tab). */
export function usePayouts(range: DateRange) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: ["wallet", "payouts", range.from, range.to],
    placeholderData: (prev) => prev,
    retry: retryOnce,
    queryFn: async () => {
      const res = await axios.get("/api/payouts", { params: range });
      return res.data.data as PayoutList;
    },
  });
}

/**
 * One payout and the payments in it (admin's payout detail). The backend
 * finds a payout by its id and settlement day, so both are needed.
 */
export function usePayoutDetail(payoutId?: number, date?: string | null) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: ["wallet", "payouts", "detail", payoutId, date],
    enabled: payoutId != null && !!date,
    retry: retryOnce,
    queryFn: async () => {
      const res = await axios.get(`/api/payouts/${payoutId}`, {
        params: { date },
      });
      return res.data.data as PayoutDetail;
    },
  });
}

/** Payments Paystack hasn't paid out yet (Local tab). */
export function usePendingPayouts() {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: ["wallet", "payouts", "pending"],
    retry: retryOnce,
    queryFn: async () => {
      const res = await axios.get("/api/payouts/pending");
      return res.data.data as PendingPayout;
    },
  });
}

/**
 * What SalesCenta owes for international sales, its payouts in the range,
 * and the payout account (shown on both tabs). Balances are all-time.
 */
export function useWalletOverview(range: DateRange) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: ["wallet", "overview", range.from, range.to],
    // Keeps the screen (and the account card) up while a new range loads.
    placeholderData: (prev) => prev,
    queryFn: async () => {
      const res = await axios.get("/api/wallet", { params: range });
      return res.data.data as WalletOverview;
    },
  });
}
