import { useState } from "react";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import { useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";

export function useUploadBlogImage(postId: string) {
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
      aspect: [16, 9],
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.[0]) return null;

    const asset = result.assets[0];
    const uri = asset.uri;
    const fileName = uri.split("/").pop() ?? `cover-${Date.now()}.jpg`;
    const mimeType = asset.mimeType ?? "image/jpeg";

    setUploading(true);
    try {
      // 1. Presign
      const presignRes = await axios.post("/api/media/presign", {
        storeId: activeStoreId,
        folder: "blog",
        files: [{ fileName, mimeType }],
      });

      const uploads =
        presignRes.data?.uploads ?? presignRes.data?.data?.uploads;
      const u = uploads?.[0];
      if (!u?.uploadUrl || !u?.key || !u?.url)
        throw new Error("Invalid presign response");

      // 2. Upload to S3
      const uploadResult = await FileSystem.uploadAsync(u.uploadUrl, uri, {
        httpMethod: "PUT",
        headers: { "Content-Type": mimeType },
      });
      if (uploadResult.status < 200 || uploadResult.status >= 300) {
        throw new Error(`S3 upload failed: ${uploadResult.status}`);
      }

      // 3. Finalize
      await axios.post("/api/media/finalize", {
        key: u.key,
        url: u.url,
        fileName,
        mimeType,
        storeId: activeStoreId,
      });

      // 4. Attach to blog post
      await axios.patch(`/api/blog-posts/${postId}`, {
        coverImageUrl: u.url,
      });

      qc.invalidateQueries({ queryKey: ["blog-post", postId] });
      qc.invalidateQueries({ queryKey: ["blog-posts"] });

      return u.url as string;
    } catch (e: any) {
      setError(e.message ?? "Upload failed");
      return null;
    } finally {
      setUploading(false);
    }
  };

  /** Use an existing library image as the cover — it's just a URL. */
  const setFromLibrary = async (url: string): Promise<string | null> => {
    setError(null);
    setUploading(true);
    try {
      await axios.patch(`/api/blog-posts/${postId}`, { coverImageUrl: url });
      qc.invalidateQueries({ queryKey: ["blog-post", postId] });
      qc.invalidateQueries({ queryKey: ["blog-posts"] });
      return url;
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
      await axios.patch(`/api/blog-posts/${postId}`, { coverImageUrl: null });
      qc.invalidateQueries({ queryKey: ["blog-post", postId] });
      qc.invalidateQueries({ queryKey: ["blog-posts"] });
    } catch (e: any) {
      setError(e.message ?? "Failed to remove image");
    } finally {
      setUploading(false);
    }
  };

  return { upload, remove, setFromLibrary, uploading, error };
}
