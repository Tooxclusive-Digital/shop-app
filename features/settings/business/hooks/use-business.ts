import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import { CompanyAccount } from "../types/company.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetCompany() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["company-account"],
    enabled,
    queryFn: async () => {
      const res = await axios.get("/api/companies");
      return (res.data.data ?? res.data) as CompanyAccount;
    },
  });
}

export function useUpdateBillingEmail() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (billingEmail: string) => {
      const res = await axios.patch("/api/companies", { billingEmail });
      return (res.data.data ?? res.data) as CompanyAccount;
    },
    onMutate: async (billingEmail) => {
      await qc.cancelQueries({ queryKey: ["company-account"] });
      const previous = qc.getQueryData<CompanyAccount>(["company-account"]);
      qc.setQueryData<CompanyAccount>(["company-account"], (old) =>
        old ? { ...old, billingEmail } : old,
      );
      return { previous };
    },
    onSuccess: (data) => {
      qc.setQueryData<CompanyAccount>(["company-account"], (old) => ({
        ...old,
        ...data,
      }));
    },
    onError: (_err, _payload, context: any) => {
      if (context?.previous) {
        qc.setQueryData(["company-account"], context.previous);
      }
    },
  });
}
