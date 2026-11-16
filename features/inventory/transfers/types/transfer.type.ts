/**
 * A transfer's steps (docs/transfers/plan.md): requested, draft, in
 * transit, partly received, received. `pending` is the draft and
 * `completed` is received: the backend's names, kept from before the
 * steps.
 */
export type TransferStatus =
  | "requested"
  | "pending"
  | "in_transit"
  | "partially_received"
  | "completed"
  | "cancelled";

export type TransferItem = {
  id: string;
  productVariantId: string;
  /** Planned. */
  quantity: number;
  quantityDispatched?: number;
  quantityReceived?: number;
  quantityDamaged?: number;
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
  /** Each end's store: they differ on a transfer between stores. */
  fromStoreId?: string | null;
  toStoreId?: string | null;
  fromStoreName?: string | null;
  toStoreName?: string | null;
  reference: string | null;
  status: TransferStatus;
  notes: string | null;
  /** Who asked for it, on a request. */
  requestedBy?: string | null;
  dispatchedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  itemsCount: number;
  totalQuantity: number;
  items: TransferItem[];
};

/** A line's variant in the destination store, on a transfer between stores. */
export type DestinationVariant = {
  id: string;
  productId: string;
  productName: string | null;
  title: string | null;
  sku: string | null;
  productStatus: string | null;
};

export type TransferDetailItem = TransferItem & {
  productId?: string | null;
  /** Between stores: the destination store's variant for this line. */
  toVariantId?: string | null;
  /** Dispatch made toVariant's product: a Draft to check and publish. */
  toVariantCreated?: boolean;
  toVariant?: DestinationVariant | null;
  quantityWrittenOff?: number;
  quantityReturned?: number;
  /** Still to arrive or be settled. */
  quantityShortfall?: number;
};

/** A single transfer, from GET /inventory/transfers/:id. */
export type TransferDetail = Omit<
  TransferListItem,
  "items" | "itemsCount" | "totalQuantity"
> & {
  fromLocationType?: string | null;
  toLocationType?: string | null;
  requestedAt?: string | null;
  dispatchedBy?: string | null;
  receivedBy?: string | null;
  cancelledBy?: string | null;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  /** False on a transfer marked in transit before dispatch moved stock. */
  stockOut?: boolean;
  requestedByName?: string | null;
  dispatchedByName?: string | null;
  receivedByName?: string | null;
  cancelledByName?: string | null;
  /** Between two stores of the company. */
  crossStore?: boolean;
  items: TransferDetailItem[];
  activity?: TransferActivity[];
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
  /** Which step it was; null on entries from before the steps. */
  step?: string | null;
  fromStatus: string | null;
  toStatus: string | null;
  /** The note given with a status change. */
  note: string | null;
  /** On "created", the lines it started with; on "items", what changed. */
  itemChanges: TransferActivityItemChange[];
};
