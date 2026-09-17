export type Tax = {
  id: string;
  companyId: string;
  storeId: string;
  name: string;
  code?: string;
  rateBps: number;
  isInclusive: boolean;
  /** Which checkouts this tax applies to. Nullable on rows written
   *  before the columns existed. */
  applyToWebsite?: boolean | null;
  applyToPos?: boolean | null;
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
  applyToWebsite?: boolean;
  applyToPos?: boolean;
  isDefault?: boolean;
  isActive?: boolean;
};

export type UpdateTaxPayload = Partial<Omit<CreateTaxPayload, "storeId">>;

export type TaxActiveFilter = "active" | "inactive" | "all";
