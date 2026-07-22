// features/products/barcodes/types/barcode-generation.type.ts

export type BarcodeFormat = "code128" | "ean13" | "qrcode";

export type GeneratedBarcodeResult = {
  variantId: string;
  barcode: string;
  barcodeImageUrl: string;
  storageKey: string;
};

export type GeneratedBarcodeError = {
  variantId: string;
  error: string;
};

export type BulkGenerateBarcodesResult = {
  total: number;
  skipped: number;
  succeeded: number;
  failed: number;
  results: GeneratedBarcodeResult[];
  errors: GeneratedBarcodeError[];
};

export type GenerateLabelsPdfResult = {
  pdfUrl: string;
  storageKey: string;
  count: number;
};
