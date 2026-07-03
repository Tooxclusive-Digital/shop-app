import { useState } from "react";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";

export type LocalImage = {
  uri: string;
  mimeType: string;
  fileName: string;
  // after upload
  key?: string;
  url?: string;
};

export function usePickProductImages(maxImages: number) {
  const [images, setImages] = useState<LocalImage[]>([]);

  const pick = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return;

    const remaining = maxImages - images.length;
    if (remaining <= 0) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: remaining > 1,
      selectionLimit: remaining,
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.length) return;

    const newImages: LocalImage[] = result.assets.map((asset) => ({
      uri: asset.uri,
      mimeType: asset.mimeType ?? "image/jpeg",
      fileName: asset.uri.split("/").pop() ?? `img-${Date.now()}.jpg`,
    }));

    setImages((prev) => [...prev, ...newImages].slice(0, maxImages));
  };

  const remove = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const clear = () => setImages([]);

  return { images, pick, remove, clear, setImages };
}

export function useUploadProductImages() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  const upload = async (
    images: LocalImage[],
    productName: string,
  ): Promise<Array<{ key: string; url: string; fileName: string; mimeType: string; altText: string; position: number }>> => {
    if (!images.length) return [];

    // 1. Presign all
    const presignRes = await axios.post("/api/media/presign", {
      storeId: activeStoreId,
      folder: "products",
      files: images.map((img) => ({
        fileName: img.fileName,
        mimeType: img.mimeType,
      })),
    });

    const uploads =
      presignRes.data?.uploads ?? presignRes.data?.data?.uploads ?? [];

    if (uploads.length !== images.length) {
      throw new Error("Presign count mismatch");
    }

    // 2. Upload each to S3
    await Promise.all(
      uploads.map(async (u: any, idx: number) => {
        const img = images[idx];
        const result = await FileSystem.uploadAsync(u.uploadUrl, img.uri, {
          httpMethod: "PUT",
          headers: { "Content-Type": img.mimeType },
        });
        if (result.status < 200 || result.status >= 300) {
          throw new Error(`S3 upload failed for image ${idx}: ${result.status}`);
        }
      }),
    );

    // 3. Finalize each
    await Promise.all(
      uploads.map(async (u: any, idx: number) => {
        const img = images[idx];
        await axios.post("/api/media/finalize", {
          key: u.key,
          url: u.url,
          fileName: img.fileName,
          mimeType: img.mimeType,
          storeId: activeStoreId,
          folder: "products",
        });
      }),
    );

    return uploads.map((u: any, idx: number) => ({
      key: u.key,
      url: u.url,
      fileName: images[idx].fileName,
      mimeType: images[idx].mimeType,
      altText: productName,
      position: idx,
    }));
  };

  return { upload };
}
