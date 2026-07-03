// features/products/hooks/use-barcode-lookup.ts
import { useMutation } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { usePOSContext } from "@/shared/providers/pos-provider";

export type BarcodeLookupResult = {
  id: string;
  title: string | null;
  sku: string | null;
  barcode: string | null;
  productName: string | null;
  regularPrice: string | null;
  salePrice: string | null;
  currency: string | null;
  isActive: boolean;
  available: number | null;
};

export function useBarcodeLookup() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async (value: string): Promise<BarcodeLookupResult> => {
      const res = await axios.get("/api/catalog/barcodes/lookup", {
        params: { value: value.trim(), storeId: activeStoreId },
      });
      return res.data.data ?? res.data;
    },
  });
}

export type POSBarcodeLookupResult = {
  id: string;
  title: string | null;
  sku: string | null;
  barcode: string | null;
  productName: string | null;
  regularPrice: string | null;
  salePrice: string | null;
  suggestedUnitPrice: number;
  currency: string | null;
  isActive: boolean;
  available: number; // ← at selected location
};

export function usePOSBarcodeLookup() {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { locationId } = usePOSContext();

  return useMutation({
    mutationFn: async (value: string): Promise<POSBarcodeLookupResult> => {
      const res = await axios.get("/api/catalog/barcodes/lookup/pos", {
        params: {
          value: value.trim(),
          storeId: activeStoreId,
          locationId,
        },
      });
      return res.data.data ?? res.data;
    },
  });
}
