import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { Nudge } from "../types/nudge.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useNudges(storeId?: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["nudges", storeId],
    enabled: enabled && !!storeId,
    queryFn: async () => {
      const res = await axios.get("/api/admin/nudges", {
        params: { storeId },
      });
      return res.data.data as Nudge[];
    },
  });
}

export function useDismissNudge() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (nudgeId: string) => {
      await axios.post(`/api/admin/nudges/${nudgeId}/dismiss`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["nudges"] });
    },
  });
}
