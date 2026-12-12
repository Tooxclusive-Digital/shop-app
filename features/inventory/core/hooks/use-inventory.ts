import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type {
  InventoryOverviewQuery,
  InventoryOverviewRow,
  StoreLocationRow,
} from "../types/inventory.type";
import type { AdjustmentReason } from "../lib/adjustment-reasons";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetStoreLocations(storeId: string | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["inventory", "store", storeId, "locations"],
    enabled: enabled && !!storeId,
    queryFn: async (): Promise<StoreLocationRow[]> => {
      const res = await axios.get(
        `/api/inventory/stores/${storeId}/locations/options`,
      );
      return res.data.data as StoreLocationRow[];
    },
  });
}

export function useGetInventoryOverview(query: InventoryOverviewQuery | null) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: [
      "inventory",
      "overview",
      query?.storeId ?? "no-store",
      query?.locationId ?? "no-location",
      query?.status ?? "any",
      (query?.search ?? "").trim() || "none",
      query?.limit ?? 50,
      query?.offset ?? 0,
    ],
    enabled: enabled && !!query?.storeId,
    queryFn: async (): Promise<InventoryOverviewRow[]> => {
      if (!query?.storeId) return [];
      const params: Record<string, any> = {
        storeId: query.storeId,
        limit: query.limit ?? 1000,
        offset: query.offset ?? 0,
      };
      if (query.locationId) params.locationId = query.locationId;
      if (query.search) params.search = query.search;
      if (query.status) params.status = query.status;

      const res = await axios.get("/api/inventory/overview", { params });
      return res.data.data as InventoryOverviewRow[];
    },
  });
}

/**
 * Hard-sets a variant's quantity at a location.
 *
 * Used by a stock tally, which counts what is physically on a shelf and
 * commits that figure rather than a delta. locationId is optional on the
 * endpoint — omitted it falls back to the default warehouse — but a
 * tally always names the location it counted.
 */
export function useSetInventoryLevel() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      productVariantId: string;
      locationId: string;
      quantity: number;
      safetyStock?: number;
    }) => {
      const res = await axios.patch("/api/inventory/items/level", {
        ...payload,
        safetyStock: payload.safetyStock ?? 0,
      });
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory", "overview"] });
    },
  });
}

/**
 * A whole tally in one go: the backend opens a stock count, records each
 * figure and applies it, so the count has an SC- number and shows on the
 * Stock Count Variance report. Each item's stock becomes its count.
 */
export function useCountNow() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      locationId: string;
      note?: string;
      lines: { productVariantId: string; counted: number }[];
    }): Promise<{ id: string; reference: string }> => {
      const res = await axios.post("/api/inventory/counts/now", payload);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory"] });
    },
  });
}

export function useAdjustInventory() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      productVariantId: string;
      locationId: string;
      delta: number;
      /** Why, for the Stock Losses report (see adjustment-reasons.ts). */
      reason?: AdjustmentReason;
      notes?: string;
    }) => {
      const res = await axios.patch("/api/inventory/items/adjust", payload);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory", "overview"] });
    },
  });
}
