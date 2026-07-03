export type Collection = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  isActive: boolean;
  imageUrl?: string | null;
  productCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateCollectionPayload = {
  name: string;
  slug?: string;
  description?: string | null;
  parentId?: string | null;
  isActive?: boolean;
  storeId?: string;
};

export type UpdateCollectionPayload = Partial<CreateCollectionPayload>;
