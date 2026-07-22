export type ContentTipCategory = "how_to" | "feature_update" | "testimonial";

export type ContentTip = {
  id: string;
  category: ContentTipCategory;
  title: string;
  body: string;
  imageUrl?: string;
  ctaLabel?: string;
  ctaUrl?: string;
};
