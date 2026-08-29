import { useState } from "react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type { MediaFile } from "@/features/media/types/media.type";

export type ResolvedServiceImage = { id: string; url: string };

/**
 * Resolves a MediaPickerSheet selection into a real media.id — the app's
 * library-first pattern (see MediaPickerSheet / CollectionImageUpload):
 * uploads go through the shared picker, which already returns a plain
 * media row for anything uploaded there or already in the library. A
 * "product-image" sourced pick is the one case that isn't already a
 * media.id — those need copying into a standalone media row first
 * (mirrors copy-to-product + finalize in use-upload-collection-image.ts).
 */
export function useServiceImageUpload() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const [resolving, setResolving] = useState(false);

  const resolveFromPicker = async (
    item: MediaFile,
  ): Promise<ResolvedServiceImage> => {
    if (item.source !== "product-image") {
      return { id: item.id, url: item.url };
    }

    setResolving(true);
    try {
      const copied = await axios.post("/api/media/copy-to-product", {
        id: item.id,
        source: "product-image",
      });
      const c = copied.data?.data ?? copied.data;

      const finalizeRes = await axios.post("/api/media/finalize", {
        key: c.key,
        url: c.url,
        fileName: c.fileName ?? item.fileName,
        mimeType: c.mimeType ?? item.mimeType,
        storeId: activeStoreId,
        folder: "services",
        tag: "service-image",
      });
      const finalized = finalizeRes.data?.data ?? finalizeRes.data;
      return { id: finalized.id, url: finalized.url ?? c.url };
    } finally {
      setResolving(false);
    }
  };

  return { resolveFromPicker, resolving };
}
