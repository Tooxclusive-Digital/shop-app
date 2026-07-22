import { useState } from "react";
import * as FileSystem from "expo-file-system/legacy";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";

export type UploadedImage = {
  url: string;
  key: string;
};

/**
 * Reusable presign/upload/finalize flow for campaign block images.
 * Mirrors the pattern in features/products/ui/variant-sheet.tsx.
 */
export function useCampaignImageUpload() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const [uploading, setUploading] = useState(false);

  const uploadImage = async (localUri: string): Promise<UploadedImage> => {
    setUploading(true);
    try {
      const fileName = localUri.split("/").pop() ?? `campaign-${Date.now()}.jpg`;
      const mimeType = "image/jpeg";

      const presignRes = await axios.post("/api/media/presign", {
        storeId: activeStoreId,
        folder: "campaigns",
        files: [{ fileName, mimeType }],
      });

      const uploads =
        presignRes.data?.uploads ?? presignRes.data?.data?.uploads ?? [];
      const u = uploads[0];
      if (!u) throw new Error("No presign URL");

      const result = await FileSystem.uploadAsync(u.uploadUrl, localUri, {
        httpMethod: "PUT",
        headers: { "Content-Type": mimeType },
      });

      if (result.status < 200 || result.status >= 300) {
        throw new Error(`Upload failed: ${result.status}`);
      }

      await axios.post("/api/media/finalize", {
        key: u.key,
        url: u.url,
        fileName,
        mimeType,
        storeId: activeStoreId,
        folder: "campaigns",
      });

      return { url: u.url, key: u.key };
    } finally {
      setUploading(false);
    }
  };

  return { uploadImage, uploading };
}
