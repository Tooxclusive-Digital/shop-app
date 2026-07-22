import { useState } from "react";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import { useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";

export function useUploadCollectionImage(collectionId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (): Promise<string | null> => {
    setError(null);

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      setError("Permission to access photos is required");
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) return null;

    const asset = result.assets[0];
    const uri = asset.uri;
    const fileName = uri.split("/").pop() ?? `upload-${Date.now()}.jpg`;
    const mimeType = asset.mimeType ?? "image/jpeg";

    setUploading(true);
    try {
      // 1. Presign — direct to backend
      const presignRes = await axios.post("/api/media/presign", {
        storeId: activeStoreId,
        folder: "categories",
        files: [{ fileName, mimeType }],
      });

      const uploads =
        presignRes.data?.uploads ?? presignRes.data?.data?.uploads;
      const u = uploads?.[0];

      if (!u?.uploadUrl || !u?.key || !u?.url) {
        throw new Error("Invalid presign response");
      }

      // 2. Upload direct to S3
      const uploadResult = await FileSystem.uploadAsync(u.uploadUrl, uri, {
        httpMethod: "PUT",
        headers: { "Content-Type": mimeType },
      });

      if (uploadResult.status < 200 || uploadResult.status >= 300) {
        throw new Error(`S3 upload failed: ${uploadResult.status}`);
      }

      // 3. Finalize with backend
      await axios.post("/api/media/finalize", {
        key: u.key,
        url: u.url,
        fileName,
        mimeType,
        storeId: activeStoreId,
      });

      // 4. Attach image to collection
      await axios.patch(`/api/catalog/categories/${collectionId}`, {
        uploadKey: u.key,
        uploadUrl: u.url,
        imageFileName: fileName,
        imageMimeType: mimeType,
        imageAltText: "Collection image",
      });

      qc.invalidateQueries({ queryKey: ["collections"] });

      return u.url as string;
    } catch (e: any) {
      setError(e.message ?? "Upload failed");
      return null;
    } finally {
      setUploading(false);
    }
  };

  /** Attach an existing library image — media rows link by id directly. */
  const setFromLibrary = async (item: {
    id: string;
    url: string;
    fileName: string;
    mimeType: string;
    source?: "media" | "product-image";
  }): Promise<string | null> => {
    setError(null);
    setUploading(true);
    try {
      if (item.source === "product-image") {
        const res = await axios.post("/api/media/copy-to-product", {
          id: item.id,
          source: "product-image",
        });
        const copied = res.data?.data ?? res.data;
        await axios.patch(`/api/catalog/categories/${collectionId}`, {
          uploadKey: copied.key,
          uploadUrl: copied.url,
          imageFileName: copied.fileName ?? item.fileName,
          imageMimeType: copied.mimeType ?? item.mimeType,
          imageAltText: "Collection image",
        });
      } else {
        await axios.patch(`/api/catalog/categories/${collectionId}`, {
          imageMediaId: item.id,
        });
      }
      qc.invalidateQueries({ queryKey: ["collections"] });
      return item.url;
    } catch (e: any) {
      setError(e.message ?? "Could not use that image");
      return null;
    } finally {
      setUploading(false);
    }
  };

  const remove = async (): Promise<void> => {
    setError(null);
    setUploading(true);
    try {
      await axios.patch(`/api/catalog/categories/${collectionId}`, {
        removeImage: true,
      });
      qc.invalidateQueries({ queryKey: ["collections"] });
    } catch (e: any) {
      setError(e.message ?? "Failed to remove image");
    } finally {
      setUploading(false);
    }
  };

  return { upload, remove, setFromLibrary, uploading, error };
}
