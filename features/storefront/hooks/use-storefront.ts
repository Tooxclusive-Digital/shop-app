import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type {
  StorefrontOverrideRow,
  StorefrontOverridesV1,
  StoreThemeStatus,
} from "../types/storefront.type";

const DEFAULT_THEME_ID = "019bacc9-5933-7f51-bb6c-df5ab583c255";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

function routes(storeId: string) {
  return {
    publishedOverride: `/api/storefront-config/admin/stores/${storeId}/override`,
    upsertOverride: `/api/storefront-config/admin/stores/${storeId}/override`,
    publishDraft: `/api/storefront-config/admin/stores/${storeId}/override/publish`,
    themeStatus: `/api/storefront-config/admin/stores/${storeId}/theme-status`,
    resolvedConfig: `/api/storefront-config/admin/stores/${storeId}/config?mode=draft`,
  };
}

export function usePublishedStorefrontOverride() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: [
      "storefront-config",
      "override",
      "published",
      activeStoreId ?? "none",
    ],
    enabled: enabled && !!activeStoreId,
    queryFn: async (): Promise<StorefrontOverrideRow | null> => {
      const res = await axios.get(routes(activeStoreId!).publishedOverride);
      return res.data?.data ?? res.data ?? null;
    },
  });
}

export function useStoreThemeStatus() {
  const axios = useAxiosAuth();
  const enabled = useEnabled();
  const { activeStoreId } = useStoreScope();

  return useQuery({
    queryKey: ["storefront-config", "theme-status", activeStoreId ?? "none"],
    enabled: enabled && !!activeStoreId,
    queryFn: async (): Promise<StoreThemeStatus> => {
      const res = await axios.get(routes(activeStoreId!).themeStatus);
      return res.data?.data ?? res.data;
    },
  });
}

export function useActiveThemeId() {
  const themeStatusQ = useStoreThemeStatus();
  const publishedQ = usePublishedStorefrontOverride();

  const themeId =
    themeStatusQ.data?.themeId ?? publishedQ.data?.themeId ?? DEFAULT_THEME_ID;

  return {
    themeId,
    isDefault: themeId === DEFAULT_THEME_ID,
    isLoading: themeStatusQ.isLoading || publishedQ.isLoading,
  };
}

export function useUpsertDraftOverride() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();
  const { session } = useAuthStore();

  return useMutation({
    mutationFn: async (
      payload: Partial<StorefrontOverridesV1> & {
        baseId?: string;
        themeId?: string | null;
      },
    ) => {
      const res = await axios.patch(
        routes(activeStoreId!).upsertOverride,
        { status: "draft", ...payload },
        {
          headers: {
            Authorization: session?.backendTokens?.accessToken
              ? `Bearer ${session.backendTokens.accessToken}`
              : undefined,
          },
        },
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["storefront-config"] });
    },
  });
}

export function usePublishDraftOverride() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();
  const { session } = useAuthStore();

  return useMutation({
    mutationFn: async () => {
      const res = await axios.post(
        routes(activeStoreId!).publishDraft,
        {},
        {
          headers: {
            Authorization: session?.backendTokens?.accessToken
              ? `Bearer ${session.backendTokens.accessToken}`
              : undefined,
          },
        },
      );
      return res.data?.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["storefront-config"] });
    },
  });
}
