export type InventoryLocation = {
  id: string;
  locationId: string;
  companyId: string;
  name: string;
  code?: string | null;
  type: "warehouse" | "retail";
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  region?: string | null;
  postalCode?: string | null;
  country?: string | null;
  isActive: boolean;
  /** Online orders can ship from here (backend #174, admin #137). */
  fulfillsOnlineOrders?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type LocationPayload = {
  name: string;
  code?: string | null;
  type: "warehouse" | "retail";
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  region?: string | null;
  postalCode?: string | null;
  country?: string | null;
  isActive?: boolean;
  fulfillsOnlineOrders?: boolean;
  storeId?: string | null;
};
