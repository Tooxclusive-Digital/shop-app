export type BlogPostStatus = "draft" | "published";

export type BlogPostListRow = {
  id: string;
  title: string;
  slug: string;
  status: BlogPostStatus;
  isFeatured: boolean;
  publishedAt: string | null;
  createdAt: string | Date;
  coverImageUrl: string | null;
};

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  content: string;
  status: BlogPostStatus;
  isFeatured: boolean;
  publishedAt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  createdAt: string;
  updatedAt: string;
  products?: Array<{ productId: string; sortOrder: number }>;
};

export type CreateBlogPostPayload = {
  title: string;
  slug: string;
  excerpt?: string | null;
  content: string;
  status?: BlogPostStatus;
  isFeatured?: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  storeId?: string;
};
