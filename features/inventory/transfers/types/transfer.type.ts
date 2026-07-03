export type TransferStatus =
  | "pending"
  | "in_transit"
  | "completed"
  | "cancelled";

export type TransferItem = {
  id: string;
  productVariantId: string;
  quantity: number;
  productName: string | null;
  variantTitle: string | null;
  sku: string | null;
};

export type TransferListItem = {
  id: string;
  companyId: string;
  fromLocationId: string;
  toLocationId: string;
  fromLocationName: string | null;
  toLocationName: string | null;
  reference: string | null;
  status: TransferStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  itemsCount: number;
  totalQuantity: number;
  items: TransferItem[];
};
