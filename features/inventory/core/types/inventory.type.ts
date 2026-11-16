export type InventoryOverviewQuery = {
  locationId?: string;
  search?: string;
  status?: "active" | "draft" | "archived";
  limit?: number;
  offset?: number;
  storeId: string;
};

export type InventoryOverviewRow = {
  locationId: string;
  locationName: string;
  locationType: string;
  productId: string;
  productName: string;
  productStatus: "active" | "draft" | "archived";
  variantId: string;
  variantTitle: string | null;
  sku: string | null;
  barcode: string | null;
  isVariantActive: boolean;
  inStock: number;
  committed: number;
  safetyStock: number;
  onHand: number;
  lowStock: boolean;
  /**
   * Never held at this location: every variant has a row at every
   * location, so this one only says it could be. Reads "Not stocked" and
   * is never low stock (backend #212).
   */
  notStocked?: boolean;
  updatedAt: string | null;
};

export type StoreLocationRow = {
  locationId: string;
  name: string;
  type: string;
  isPrimary: boolean;
  isActive: boolean;
};

export type InventoryGroupRow = {
  productName: string;
  productId: string;
  inStock: number;
  committed: number;
  onHand: number;
  lowStock: boolean;
  /** No variant of it has ever been held here. */
  notStocked: boolean;
  children: InventoryOverviewRow[];
};
