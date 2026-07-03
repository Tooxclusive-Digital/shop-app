export type LedgerTab =
  | "all"
  | "deductions"
  | "reservations"
  | "releases"
  | "transfers"
  | "adjustments";

export const LEDGER_TAB_TO_TYPES: Record<LedgerTab, string[] | undefined> = {
  all: undefined,
  deductions: ["fulfill", "pos_deduct"],
  reservations: ["reserve"],
  releases: ["release"],
  transfers: ["transfer_in", "transfer_out"],
  adjustments: ["adjustment"],
};

export type InventoryLedgerRow = {
  id: string;
  companyId: string;
  locationId: string;
  locationName: string | null;
  productVariantId: string;
  variantName: string | null;
  sku: string | null;
  deltaAvailable: number;
  deltaReserved: number;
  type: string;
  refType: string | null;
  refId: string | null;
  note: string | null;
  meta: any | null;
  createdAt: string;
};

export type LedgerListResponse = {
  rows: InventoryLedgerRow[];
  count: number;
  limit: number;
  offset: number;
};
