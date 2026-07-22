import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type {
  Campaign,
  CreateCampaignPayload,
  UpdateCampaignPayload,
  CampaignAudienceType,
} from "../types/campaign.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetCampaigns(
  storeId: string | null | undefined,
  status?: string,
  search?: string,
) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["campaigns", { storeId, status, search }],
    enabled: enabled && Boolean(storeId),
    queryFn: async () => {
      const res = await axios.get("/api/campaigns", {
        params: {
          storeId,
          status: status || undefined,
          search: search?.trim() || undefined,
        },
      });
      const payload = res.data.data as {
        rows: Campaign[];
        count: number;
        limit: number;
        offset: number;
      };
      return payload;
    },
  });
}

export function useGetCampaign(id: string | null | undefined) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["campaign", id],
    enabled: enabled && Boolean(id),
    queryFn: async () => {
      const res = await axios.get(`/api/campaigns/${id}`);
      return res.data.data as Campaign;
    },
  });
}

export function useCreateCampaign() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateCampaignPayload) => {
      const res = await axios.post("/api/campaigns", payload);
      return res.data.data as Campaign;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["campaigns"] });
    },
  });
}

export function useUpdateCampaign() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateCampaignPayload;
    }) => {
      const res = await axios.patch(`/api/campaigns/${id}`, payload);
      return res.data.data as Campaign;
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["campaign", variables.id] });
      qc.invalidateQueries({ queryKey: ["campaigns"] });
    },
  });
}

export function useDeleteCampaign() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await axios.delete(`/api/campaigns/${id}`);
      return res.data.data as { success: boolean };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["campaigns"] });
    },
  });
}

export function useScheduleCampaign() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      scheduledAt,
    }: {
      id: string;
      scheduledAt: string;
    }) => {
      const res = await axios.post(`/api/campaigns/${id}/schedule`, {
        scheduledAt,
      });
      return res.data.data as Campaign;
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["campaign", variables.id] });
      qc.invalidateQueries({ queryKey: ["campaigns"] });
    },
  });
}

export function useUnscheduleCampaign() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await axios.post(`/api/campaigns/${id}/unschedule`);
      return res.data.data as Campaign;
    },
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: ["campaign", id] });
      qc.invalidateQueries({ queryKey: ["campaigns"] });
    },
  });
}

export function useSendCampaign() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await axios.post(`/api/campaigns/${id}/send`);
      return res.data.data as { success: boolean; sentCount: number };
    },
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: ["campaign", id] });
      qc.invalidateQueries({ queryKey: ["campaigns"] });
    },
  });
}

export function useSendTestCampaign() {
  const axios = useAxiosAuth();

  return useMutation({
    mutationFn: async ({ id, toEmail }: { id: string; toEmail: string }) => {
      const res = await axios.post(`/api/campaigns/${id}/test`, { toEmail });
      return res.data.data as { success: boolean; sentTo: string };
    },
  });
}

export function useDownloadReportPdf() {
  const axios = useAxiosAuth();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await axios.get(`/api/campaigns/${id}/report/pdf`);
      return res.data.data as { pdfUrl: string; fileName: string };
    },
  });
}

export function useDownloadReportCsv() {
  const axios = useAxiosAuth();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await axios.get(`/api/campaigns/${id}/report/csv`);
      return res.data.data as { csv: string; fileName: string };
    },
  });
}

export function useAudienceCount(
  storeId: string | null | undefined,
  audienceType: CampaignAudienceType,
) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["campaign-audience-count", storeId, audienceType],
    enabled: enabled && Boolean(storeId),
    queryFn: async () => {
      const res = await axios.get("/api/campaigns/audience/count", {
        params: { storeId, audienceType },
      });
      return res.data.data as number;
    },
  });
}
