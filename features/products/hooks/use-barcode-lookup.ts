// features/products/hooks/use-barcode-lookup.ts
import { useMutation } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";

export type BarcodeLookupResult = {
  id: string;
  productId: string;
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
      // A scan fired before store scope finishes hydrating would otherwise
      // go out with storeId: undefined — fail clearly here instead of
      // letting an unscoped lookup return an unexpected/empty shape that
      // downstream code (e.g. routing to result.productId) doesn't guard.
      if (!activeStoreId) {
        throw new Error("No active store selected.");
      }
      const res = await axios.get("/api/catalog/barcodes/lookup", {
        params: { value: value.trim(), storeId: activeStoreId },
      });
      return res.data.data ?? res.data;
    },
  });
}

