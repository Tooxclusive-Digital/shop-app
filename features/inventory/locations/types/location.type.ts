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
  storeId?: string | null;
};
