import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";

export type AuditLogRow = {
  id: string;
  timestamp: string;
  entity: string;
  entityId: string | null;
  action: string;
  details: string | null;
  changes: Record<string, unknown> | null;
  ipAddress: string | null;
  name: string;
  role: string;
};

export function useAuditLogs() {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();

  return useQuery<AuditLogRow[]>({
    queryKey: ["audit-logs"],
    enabled: Boolean(session?.backendTokens?.accessToken),
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = await axios.get("/api/audit/logs");
      return res.data.data ?? res.data;
    },
  });
}
