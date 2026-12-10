export type ProductStatus = "draft" | "active" | "archived";
export type ProductType = "simple" | "variable" | "bundle";

export const STATUS_LABEL: Record<ProductStatus, string> = {
  draft: "Draft",
  active: "Published",
  archived: "Archived",
};

export type ProductListRow = {
  id: string;
  name: string;
  createdAt: string | Date;
  status: ProductStatus;
  stock: number;
  minPrice: number | null;
  maxPrice: number | null;
  priceLabel: string | null;
  imageUrl: string | null;
  categories: { id: string; name: string }[];
  price_html: string;
  variantCount: number;
  productType: ProductType;
};

export type ProductImage = {
  id?: string;
  url: string;
  altText?: string | null;
  position?: number;
  fileName?: string | null;
  /** "video/mp4" or "video/webm" for the product's one video (#101). */
  mimeType?: string | null;
  /** Bytes, when known. */
  size?: number | null;
};

export type Product = {
  id: string;
  companyId: string;
  name: string;
  description: string | null;
  slug: string;
  status: ProductStatus;
  productType: ProductType;
  seoTitle: string | null;
  seoDescription: string | null;
  metadata: Record<string, any>;
  imageUrl: string | null;
  images?: ProductImage[];
  defaultImageIndex?: number;
  moq?: string | number | null;
  // simple product fields
  sku?: string | null;
  barcode?: string | null;
  regularPrice?: string | number | null;
  salePrice?: string | number | null;
  /** What the merchant pays. Never shown to a customer — it is what makes
   *  margin and cost of goods reportable. */
  costPrice?: string | number | null;
  stockQuantity?: string | number | null;
  lowStockThreshold?: string | number | null;
  weight?: string | number | null;
  length?: string | number | null;
  width?: string | number | null;
  height?: string | number | null;
  /** What length, width and height are in: cm, m, in or ft. */
  dimensionUnit?: string | null;
  categoryIds?: string[];
  channels?: ("storefront" | "pos")[];
  links?: {
    related: string[];
    upsell: string[];
    cross_sell: string[];
  };
};

export type ProductOptionValue = {
  id: string;
  value: string;
  position: number;
};

export type ProductOption = {
  id: string;
  productId: string;
  name: string;
  position: number;
  values: ProductOptionValue[];
};

export type ProductVariant = {
  id: string;
  productId: string;
  title: string | null;
  sku: string | null;
  barcode: string | null;
  option1: string | null;
  option2: string | null;
  option3: string | null;
  isActive: boolean;
  regularPrice: string;
  salePrice: string | null;
  costPrice: string | null;
  weight: string | null;
  length: string | null;
  width: string | null;
  height: string | null;
  /** What length, width and height are in: cm, m, in or ft. */
  dimensionUnit?: string | null;
  image?: { id: string; url: string; altText?: string | null } | null;
  inventory?: {
    stockQuantity: number | null;
    lowStockThreshold: number | null;
  } | null;
};
