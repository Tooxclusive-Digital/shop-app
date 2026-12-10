import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";

const BASE = "/api/billing/bank-accounts";
const QK = ["billing", "bank-accounts"] as const;

export type BankAccount = {
  id: string;
  companyId: string;
  /** Null means the account is usable by every store in the company. */
  storeId: string | null;
  label: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  /** UK sort code / routing number. A customer outside Nigeria can't
   * transfer from an account number alone. */
  sortCode: string | null;
  /** Settlement currency, from the owning store or the company. */
  currency: string | null;
  /** Paystack bank code — NGN accounts only, and only once verified. */
  bankCode: string | null;
  /** When Paystack confirmed the account. Null is normal rather than a
   * failure: verification is NGN-only, so no non-Nigerian account has one. */
  verifiedAt: string | null;
  usableForInvoice: boolean;
  usableForCheckout: boolean;
  /** Card payments taken on a POS machine are recorded as paid into this
   * account (backend #307): one per store, or one company-wide. */
  defaultForCard?: boolean;
  /** The Paystack subaccount destination. At most one per company. */
  isPayoutAccount: boolean;
  paystackSubaccountCode: string | null;
  instructions: string | null;
  requireProof: boolean;
  tin: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type PaystackBank = {
  name: string;
  code: string;
  currency: string;
};

export type BankAccountInput = {
  label: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  bankCode?: string | null;
  sortCode?: string | null;
  /** True when Paystack resolved the account and returned this name. */
  verified?: boolean;
  usableForInvoice?: boolean;
  usableForCheckout?: boolean;
  defaultForCard?: boolean;
  instructions?: string | null;
  requireProof?: boolean;
  tin?: string | null;
  storeId?: string | null;
};

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

/**
 * Bank accounts available to the active store — its own, plus every
 * company-wide one.
 *
 * Scoped rather than company-wide so a merchant running an NGN store and a
 * GBP store isn't offered the wrong-currency account, which would put the
 * wrong bank details in front of a customer.
 */
export function useListBankAccounts(
  opts: {
    /** A record's own store (an order's, an invoice's); the active store
     * by default. */
    storeId?: string | null;
    enabled?: boolean;
  } = {},
) {
  const axios = useAxiosAuth();
  const signedIn = useEnabled();
  const { activeStoreId } = useStoreScope();
  const storeId = opts.storeId !== undefined ? opts.storeId : activeStoreId;

  return useQuery({
    queryKey: [...QK, storeId ?? "all"],
    enabled: signedIn && (opts.enabled ?? true),
    queryFn: async (): Promise<BankAccount[]> => {
      const res = await axios.get(BASE, {
        params: storeId ? { storeId } : undefined,
      });
      return res.data.data;
    },
  });
}

/**
 * Banks available for a currency.
 *
 * An empty list is meaningful rather than an error: Paystack covers NGN with
 * 283 banks and returns nothing for GBP, so an empty result is how the form
 * knows to fall back to a typed bank name and skip verification entirely.
 */
export function useListBanks(currency: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: [...QK, "banks", currency ?? "NGN"],
    enabled,
    // Effectively static — no reason to refetch while the merchant fills in
    // the rest of the form.
    staleTime: 1000 * 60 * 60,
    queryFn: async (): Promise<PaystackBank[]> => {
      const res = await axios.get(`${BASE}/banks`, {
        params: { currency: currency ?? "NGN" },
      });
      return res.data.data ?? [];
    },
  });
}

/**
 * Resolves an account number to the name on the account.
 *
 * This is the whole of "verified": Paystack confirming the number and bank
 * belong to that name, so a typo can't quietly route a customer's payment to
 * someone else's account.
 */
export function useResolveAccount() {
  const axios = useAxiosAuth();

  return useMutation({
    mutationFn: async (input: { accountNumber: string; bankCode: string }) => {
      const res = await axios.get(`${BASE}/resolve`, { params: input });
      return res.data.data as {
        accountNumber: string;
        accountName: string | null;
      };
    },
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: QK });
    // Paystack's card derives its readiness from these rows — verifying an
    // account is exactly what makes it usable as a payout destination.
    qc.invalidateQueries({ queryKey: ["payment-methods"] });
    qc.invalidateQueries({ queryKey: ["paystack-subaccount"] });
  };
}

export function useCreateBankAccount() {
  const axios = useAxiosAuth();
  const invalidate = useInvalidate();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async (input: BankAccountInput) => {
      const res = await axios.post(BASE, {
        ...input,
        storeId: input.storeId ?? activeStoreId,
      });
      return res.data.data as BankAccount;
    },
    onSuccess: invalidate,
  });
}

export function useUpdateBankAccount() {
  const axios = useAxiosAuth();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: async ({
      id,
      ...input
    }: BankAccountInput & { id: string }) => {
      const res = await axios.patch(`${BASE}/${id}`, input);
      return res.data.data as BankAccount;
    },
    onSuccess: invalidate,
  });
}

export function useDeleteBankAccount() {
  const axios = useAxiosAuth();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await axios.delete(`${BASE}/${id}`);
      return res.data;
    },
    onSuccess: invalidate,
  });
}

/** Makes an account the one Paystack settles to. The subaccount is created
 * from its own bank details, so nothing is re-entered. */
export function useSetPayoutAccount() {
  const axios = useAxiosAuth();
  const invalidate = useInvalidate();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await axios.post(
        `${BASE}/${id}/payout`,
        {},
        { params: activeStoreId ? { storeId: activeStoreId } : undefined },
      );
      return res.data.data;
    },
    onSuccess: invalidate,
  });
}
