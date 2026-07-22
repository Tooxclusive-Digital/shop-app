export type Tax = {
  id: string;
  companyId: string;
  storeId: string;
  name: string;
  code?: string;
  rateBps: number;
  isInclusive: boolean;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreateTaxPayload = {
  storeId: string;
  name: string;
  code?: string;
  rateBps: number;
  isInclusive?: boolean;
  isDefault?: boolean;
  isActive?: boolean;
};

export type UpdateTaxPayload = Partial<Omit<CreateTaxPayload, "storeId">>;

export type TaxActiveFilter = "active" | "inactive" | "all";
