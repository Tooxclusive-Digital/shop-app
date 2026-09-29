// features/storefront/hooks/use-customiser-lite.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as FileSystem from "expo-file-system/legacy";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

/**
 * Data layer for the lite website editor.
 *
 * Semantics that matter (mirrors the web customiser's contract):
 * - The RESOLVED draft config (base theme + draft override merged) supplies
 *   the current effective values for prefilling the form.
 * - The RAW draft override is the write base — PATCH replaces each top-level
 *   section wholesale, so every save must spread the existing raw section
 *   and only change the edited keys, or sibling customisations (e.g. nav
 *   changes made on web) would be wiped.
 * - Publish copies the draft override over the published one.
 */
export function useStorefrontDraft(storeId: string | null) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: ["storefront", "customiser-lite", storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const [resolvedRes, overrideRes, statusRes] = await Promise.all([
        axios.get(
          `/api/storefront-config/admin/stores/${storeId}/config?mode=draft`,
        ),
        axios.get(
          `/api/storefront-config/admin/stores/${storeId}/override?status=draft`,
        ),
        axios.get(
          `/api/storefront-config/admin/stores/${storeId}/theme-status`,
        ),
      ]);
      const resolved = resolvedRes.data?.data ?? resolvedRes.data;
      const override = overrideRes.data?.data ?? overrideRes.data;
      const status = statusRes.data?.data ?? statusRes.data;
      return { resolved, override, status };
    },
  });
}

export type OverrideSections = {
  baseId?: string;
  theme?: unknown;
  seo?: unknown;
  header?: unknown;
  footer?: unknown;
  pages?: unknown;
};

export function useSaveStorefrontDraft(storeId: string | null) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (sections: OverrideSections) => {
      const res = await axios.patch(
        `/api/storefront-config/admin/stores/${storeId}/override`,
        { status: "draft", ...sections },
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["storefront", "customiser-lite", storeId],
      });
      // Also invalidates useStoreThemeStatus's ["storefront-config",
      // "theme-status", ...] key (prefix match) — its hasDraftChanges
      // flag drives the Preview draft / Save draft swap in the actions
      // bar, and without this a save leaves it stale, so the button
      // could keep offering "Save draft" on a screen that has nothing
      // left unsaved.
      qc.invalidateQueries({ queryKey: ["storefront-config"] });
    },
  });
}

export function usePublishStorefront(storeId: string | null) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await axios.post(
        `/api/storefront-config/admin/stores/${storeId}/override/publish`,
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["storefront", "customiser-lite", storeId],
      });
      // Same reasoning as useSaveStorefrontDraft above, and it matters
      // more here: without it, hasDraftChanges stays true after a
      // publish and the actions bar keeps offering "Preview draft" for
      // a draft that's now identical to the live site — a stale button
      // offering to preview nothing new.
      qc.invalidateQueries({ queryKey: ["storefront-config"] });
      // The onboarding checklist's "online_store_customization" task is
      // keyed off publish state — invalidate here (not in
      // useSaveStorefrontDraft above) so the checklist updates as soon as
      // the merchant actually goes live, instead of relying on its 30s
      // staleTime or a cold app restart.
      qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
  });
}

/** Presign → S3 PUT → finalize, returning the public URL for the config. */
export function useUploadStorefrontImage() {
  const axios = useAxiosAuth();
  return useMutation({
    mutationFn: async ({
      storeId,
      uri,
      fileName,
      mimeType,
    }: {
      storeId: string;
      uri: string;
      fileName: string;
      mimeType: string;
    }): Promise<string> => {
      const presignRes = await axios.post("/api/media/presign", {
        storeId,
        folder: "storefront",
        files: [{ fileName, mimeType }],
      });
      const uploads =
        presignRes.data?.uploads ?? presignRes.data?.data?.uploads;
      const u = uploads?.[0];
      if (!u?.uploadUrl || !u?.key || !u?.url) {
        throw new Error("Invalid presign response");
      }

      const uploadResult = await FileSystem.uploadAsync(u.uploadUrl, uri, {
        httpMethod: "PUT",
        headers: { "Content-Type": mimeType },
      });
      if (uploadResult.status < 200 || uploadResult.status >= 300) {
        throw new Error(`Upload failed: ${uploadResult.status}`);
      }

      await axios.post("/api/media/finalize", {
        key: u.key,
        url: u.url,
        fileName,
        mimeType,
        storeId,
        folder: "storefront",
        tag: "storefront-image",
      });

      return u.url as string;
    },
  });
}
