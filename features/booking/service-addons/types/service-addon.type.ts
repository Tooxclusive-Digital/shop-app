export type ServiceAddon = {
  id: string;
  name: string;
  description: string | null;
  priceMinor: number;
  currency: string;
  sortOrder: number;
  isActive: boolean;
};

export type CreateServiceAddonPayload = {
  storeId: string;
  name: string;
  description?: string;
  priceMinor: number;
  sortOrder?: number;
  isActive?: boolean;
};

export type UpdateServiceAddonPayload = Partial<
  Omit<CreateServiceAddonPayload, "storeId">
>;
