import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export type BankAccount = {
  id: string;
  companyId: string;
  label: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  tin: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useListBankAccounts() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["billing", "bank-accounts"],
    enabled,
    queryFn: async (): Promise<BankAccount[]> => {
      const res = await axios.get("/api/billing/bank-accounts");
      return res.data.data;
    },
  });
}
