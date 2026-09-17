export type ProductColor = {
  id: string;
  companyId: string;
  name: string;
  hex: string;
  /** Phase 2 — patterns and textures. Always null for now. */
  imageUrl: string | null;
  position: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

/** A palette entry with the number of option values referencing it. */
export type ProductColorWithUsage = ProductColor & {
  usageCount: number;
};

export type CreateColorPayload = {
  name: string;
  hex: string;
  position?: number;
};

export type UpdateColorPayload = Partial<CreateColorPayload>;

/**
 * The API answers a create with whether it made a new row or resolved to
 * one that already existed — "red" when the merchant has "Red".
 */
export type CreateColorResult = {
  color: ProductColor;
  created: boolean;
};
