import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as FileSystem from "expo-file-system/legacy";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type { MediaFile } from "../types/media.type";

export type GetMediaParams = {
  storeId?: string;
  search?: string;
  limit?: number;
};

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetMediaFiles(params: GetMediaParams = {}) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  const normalized = {
    storeId: params.storeId || undefined,
    search: params.search?.trim() || undefined,
    limit: params.limit ?? 60,
  };

  return useQuery({
    queryKey: ["media-files", normalized],
    enabled: enabled && Boolean(normalized.storeId),
    queryFn: async () => {
      const res = await axios.get("/api/media/list", { params: normalized });
      const payload = res.data.data ?? res.data;
      const rows = Array.isArray(payload) ? payload : (payload.rows ?? []);
      return rows as MediaFile[];
    },
  });
}

export function useDeleteMediaFile() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await axios.delete(`/api/media/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["media-files"] });
    },
  });
}

export function useUploadMediaFile() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      storeId,
      file,
      fileName,
      mimeType,
    }: {
      storeId: string;
      file: { uri: string; name: string; type: string };
      fileName: string;
      mimeType: string;
    }) => {
      // 1) presign — same endpoint as collection image upload
      const presignRes = await axios.post("/api/media/presign", {
        storeId,
        folder: "files",
        files: [{ fileName, mimeType }],
      });

      const uploads =
        presignRes.data?.uploads ?? presignRes.data?.data?.uploads;
      const u = uploads?.[0];

      if (!u?.uploadUrl || !u?.key || !u?.url) {
        throw new Error("Invalid presign response");
      }

      // 2) PUT to S3 via FileSystem.uploadAsync — same as collection image
      const uploadResult = await FileSystem.uploadAsync(u.uploadUrl, file.uri, {
        httpMethod: "PUT",
        headers: { "Content-Type": mimeType },
      });

      if (uploadResult.status < 200 || uploadResult.status >= 300) {
        throw new Error(`S3 upload failed: ${uploadResult.status}`);
      }

      // 3) finalize
      await axios.post("/api/media/finalize", {
        key: u.key,
        url: u.url,
        fileName,
        mimeType,
        storeId,
        folder: "files",
        tag: "file-upload",
      });

      qc.invalidateQueries({ queryKey: ["media-files"] });
    },
  });
}
