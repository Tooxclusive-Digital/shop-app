export type MediaFile = {
  id: string;
  storeId: string;
  companyId: string;
  url: string;
  fileName: string;
  mimeType: string;
  size: number | null;
  width?: number | null;
  height?: number | null;
  folder?: string | null;
  tag?: string | null;
  source?: "media" | "product-image";
  createdAt: string | Date;
};
