import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";

export type CompanyUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role?: string | null;
  isVerified?: boolean;
  isActive?: boolean;
};

export type CompanyRole = {
  id: string;
  name: string;
};

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useCompanyUsers() {
  const axios = useAxiosAuth();

  return useQuery<CompanyUser[]>({
    queryKey: ["company-users"],
    enabled: useEnabled(),
    queryFn: async () => {
      const res = await axios.get("/api/auth/company-users");
      return res.data.data ?? res.data;
    },
  });
}

export function useCompanyRoles() {
  const axios = useAxiosAuth();

  return useQuery<CompanyRole[]>({
    queryKey: ["company-roles"],
    enabled: useEnabled(),
    queryFn: async () => {
      const res = await axios.get("/api/permissions/company/roles");
      return res.data.data ?? res.data;
    },
  });
}

export function useInviteUser() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      email: string;
      name: string;
      companyRoleId?: string;
      storeIds?: string[];
    }) => {
      const res = await axios.post("/api/auth/invite", payload);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["company-users"] });
    },
  });
}
