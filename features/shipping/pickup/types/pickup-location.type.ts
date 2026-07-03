export type PickupLocation = {
  id: string;
  name: string;
  isActive: boolean;
  inventoryLocationId: string | null;
  address: Record<string, any> | null;
  instructions?: string | null;
  createdAt?: string;
  updatedAt?: string;
  inventoryName: string;
  address1?: string;
  address2?: string | null;
  state: string | null;
};

export type CreatePickupLocationInput = {
  name: string;
  storeId?: string | null;
  inventoryLocationId?: string | null;
  isActive?: boolean | null;
  instructions?: string | null;
  address1?: string;
  address2?: string | null;
  state?: string;
};

export type UpdatePickupLocationInput = Partial<CreatePickupLocationInput>;
