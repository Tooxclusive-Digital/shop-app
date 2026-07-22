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
  /** Present when picked from the media library instead of the device. */
  library?: { id: string; source: "media" | "product-image" };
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

  /** Append picks from the media library (already-hosted images). */
  const addFromLibrary = (
    items: {
      id: string;
      url: string;
      fileName: string;
      mimeType: string;
      source?: "media" | "product-image";
    }[],
  ) => {
    setImages((prev) => {
      const remaining = maxImages - prev.length;
      const picked = items.slice(0, remaining).map((item) => ({
        uri: item.url,
        mimeType: item.mimeType || "image/jpeg",
        fileName: item.fileName || "library-image.jpg",
        library: {
          id: item.id,
          source: item.source ?? ("media" as const),
        },
      }));
      return [...prev, ...picked].slice(0, maxImages);
    });
  };

  return { images, pick, remove, clear, setImages, addFromLibrary };
}

export function useUploadProductImages() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  const upload = async (
    images: LocalImage[],
    productName: string,
  ): Promise<Array<{ key: string; url: string; fileName: string; mimeType: string; altText: string; position: number }>> => {
    if (!images.length) return [];

    // Library picks are copied server-side into a product-owned key —
    // deleting the library original can never break the product. Device
    // picks go through presign + PUT as before. Order/positions preserved.
    const dtoByIndex: Array<{
      key: string;
      url: string;
      fileName: string;
      mimeType: string;
      altText: string;
      position: number;
    } | null> = images.map(() => null);

    const libraryEntries = images
      .map((img, idx) => ({ img, idx }))
      .filter((e) => e.img.library);
    await Promise.all(
      libraryEntries.map(async (e) => {
        const res = await axios.post("/api/media/copy-to-product", {
          id: e.img.library!.id,
          source: e.img.library!.source,
        });
        const copied = res.data?.data ?? res.data;
        dtoByIndex[e.idx] = {
          key: copied.key,
          url: copied.url,
          fileName: copied.fileName ?? e.img.fileName,
          mimeType: copied.mimeType ?? e.img.mimeType,
          altText: productName,
          position: e.idx,
        };
      }),
    );

    const deviceEntries = images
      .map((img, idx) => ({ img, idx }))
      .filter((e) => !e.img.library);
    const deviceImages = deviceEntries.map((e) => e.img);
    if (!deviceImages.length) {
      return dtoByIndex.filter(Boolean) as NonNullable<
        (typeof dtoByIndex)[number]
      >[];
    }

    // 1. Presign all
    const presignRes = await axios.post("/api/media/presign", {
      storeId: activeStoreId,
      folder: "products",
      files: deviceImages.map((img) => ({
        fileName: img.fileName,
        mimeType: img.mimeType,
      })),
    });

    const uploads =
      presignRes.data?.uploads ?? presignRes.data?.data?.uploads ?? [];

    if (uploads.length !== deviceImages.length) {
      throw new Error("Presign count mismatch");
    }

    // 2. Upload each to S3
    await Promise.all(
      uploads.map(async (u: any, idx: number) => {
        const img = deviceImages[idx];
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
        const img = deviceImages[idx];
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

    uploads.forEach((u: any, i: number) => {
      const e = deviceEntries[i];
      dtoByIndex[e.idx] = {
        key: u.key,
        url: u.url,
        fileName: e.img.fileName,
        mimeType: e.img.mimeType,
        altText: productName,
        position: e.idx,
      };
    });

    return dtoByIndex.filter(Boolean) as NonNullable<
      (typeof dtoByIndex)[number]
    >[];
  };

  return { upload };
}
