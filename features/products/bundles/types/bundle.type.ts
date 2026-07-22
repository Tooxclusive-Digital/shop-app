import type { ProductListRow, ProductStatus } from "@/features/products/types/product.type";

export type BundleListRow = Omit<ProductListRow, "productType"> & {
  productType: "bundle";
};

export type BundleEdit = {
  id: string;
  name: string;
  description: string | null;
  status: ProductStatus;
  productType: "bundle";
  seoTitle: string | null;
  seoDescription: string | null;
  metadata: Record<string, any>;
  createdAt: string | Date;
  updatedAt: string | Date;
  moq?: string | number | null;
  defaultImageId?: string | null;
  images: { id?: string; url: string; altText?: string | null; position?: number }[];
  defaultImageIndex?: number;
  categoryIds: string[];
  links?: {
    related: string[];
    upsell: string[];
    cross_sell: string[];
  };
};

export type BundleComponentProduct = {
  id: string;
  componentProductId: string;
  quantity: number;
  sortOrder: number;
  productName: string;
  productSlug: string;
  imageUrl: string | null;
};

export type BundleComponentsResponse = {
  components: BundleComponentProduct[];
  discountPercent: number;
};

export type UpdateBundleComponentsItem = {
  componentProductId: string;
  quantity: number;
};

export type UpdateBundleComponentsPayload = {
  items: UpdateBundleComponentsItem[];
  discountPercent: number;
};

export type CreateBundlePayload = {
  storeId?: string | null;
  productType: "bundle";
  status: "active";
  name: string;
  description?: string | null;
  metadata?: Record<string, any>;
  categoryIds?: string[];
};

export type UpdateBundleMetadataPayload = {
  storeId?: string | null;
  name: string;
  description?: string | null;
  metadata?: Record<string, any>;
  categoryIds?: string[];
};

export type PlanLimitErrorBody = {
  code: "PLAN_LIMIT" | "SUBSCRIPTION_INACTIVE";
  feature: string;
  currentPlan: string;
  requiredPlan: string;
  message: string;
};
