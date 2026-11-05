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

export type TransferActivityItemChange = {
  productVariantId: string;
  productName: string | null;
  variantTitle: string | null;
  sku: string | null;
  /** 0 when the line was added; null when the earlier list isn't on record. */
  before: number | null;
  /** 0 when the line was removed. */
  after: number;
};

/** One entry of a transfer's audit trail (backend #199), newest first. */
export type TransferActivity = {
  id: string;
  at: string;
  /** The person's name; null once their account is gone. */
  by: string | null;
  kind: "created" | "status" | "items" | "updated";
  fromStatus: string | null;
  toStatus: string | null;
  /** The note given with a status change. */
  note: string | null;
  /** On "created", the lines it started with; on "items", what changed. */
  itemChanges: TransferActivityItemChange[];
};
