// features/products/barcodes/hooks/use-barcode-generation.ts
import { useMutation } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type {
  BarcodeFormat,
  BulkGenerateBarcodesResult,
  GenerateLabelsPdfResult,
} from "../types/barcode-generation.type";

export function useBulkGenerateForStore() {
  const axios = useAxiosAuth();

  return useMutation({
    mutationFn: async (params: {
      storeId: string;
      format?: BarcodeFormat;
      skipExisting?: boolean;
    }): Promise<BulkGenerateBarcodesResult> => {
      const { storeId, ...body } = params;
      const res = await axios.post(
        `/api/catalog/barcodes/stores/${storeId}/generate-all`,
        body,
      );
      return res.data.data ?? res.data;
    },
  });
}

export function useGenerateLabelsPdf() {
  const axios = useAxiosAuth();

  return useMutation({
    mutationFn: async (params: {
      variantIds: string[];
      format?: BarcodeFormat;
    }): Promise<GenerateLabelsPdfResult> => {
      const res = await axios.post("/api/catalog/barcodes/labels/pdf", params);
      return res.data.data ?? res.data;
    },
  });
}
