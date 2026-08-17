export type ServiceCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  serviceCount: number;
};

export type CreateServiceCategoryPayload = {
  storeId: string;
  name: string;
  slug?: string;
  description?: string;
  sortOrder?: number;
  isActive?: boolean;
};

export type UpdateServiceCategoryPayload = Partial<
  Omit<CreateServiceCategoryPayload, "storeId">
>;
