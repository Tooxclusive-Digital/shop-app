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
  // Set on the web only (admin #241–#245). The app shows them and sends
  // them back untouched: the backend replaces every item on save, so an
  // item sent without them loses them.
  /** Null offers every active variant. */
  allowedVariantIds?: string[] | null;
  /** A choice item: the shopper picks one of these products. */
  choiceProductIds?: string[] | null;
  choices?: { productId: string; name: string }[];
  label?: string | null;
  /** The name of the pick between the products, e.g. "Scent". */
  choiceLabel?: string | null;
};

export type BundlePriceMode = "discount" | "fixed";

export type BundleComponentsResponse = {
  components: BundleComponentProduct[];
  discountPercent: number;
  // Also web-only, and reset to their defaults when left out of a save.
  priceMode?: BundlePriceMode;
  fixedPrice?: number | null;
  /** Option names ("size") picked once for every item. */
  sharedOptions?: string[];
};

export type UpdateBundleComponentsItem = {
  componentProductId: string;
  quantity: number;
  allowedVariantIds?: string[] | null;
  choiceProductIds?: string[] | null;
  label?: string | null;
  choiceLabel?: string | null;
};

export type UpdateBundleComponentsPayload = {
  items: UpdateBundleComponentsItem[];
  discountPercent: number;
  priceMode?: BundlePriceMode;
  fixedPrice?: number | null;
  sharedOptions?: string[];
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
