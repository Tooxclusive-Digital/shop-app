export type StorefrontOverrideStatus = "draft" | "published";

export type StorefrontOverridesV1 = {
  theme?: { assets?: { logoUrl?: string }; [k: string]: any };
  seo?: {
    title?: string;
    description?: string;
    siteName?: string;
    canonicalBaseUrl?: string;
    ogImage?: { url?: string; alt?: string };
  };
  header?: any;
  footer?: any;
  pages?: any;
  ui?: {
    headerMenu?: { about?: boolean; contact?: boolean; blog?: boolean };
    [k: string]: any;
  };
};

export type StorefrontOverrideRow = {
  id: string;
  companyId: string;
  storeId: string;
  baseId: string;
  themeId: string | null;
  status: StorefrontOverrideStatus;
  theme: Record<string, any>;
  ui: Record<string, any>;
  seo: Record<string, any>;
  header: Record<string, any>;
  footer: Record<string, any>;
  pages: Record<string, any>;
  publishedAt: string | null;
  updatedAt: string;
};

export type StoreThemeStatus = {
  hasPublishedTheme: boolean;
  themeId: string | null;
  isDefaultTheme: boolean;
  isLive: boolean;
  /** Whether there's a saved draft worth previewing — no publish yet,
   * or the draft was saved more recently than the last publish. Backs
   * the "Preview draft" button's gate, same as admin's. */
  hasDraftChanges?: boolean;
};

export type ThemeGalleryItem = {
  id: string;
  name: string;
  description?: string;
  imageSrc: string;
  disabled?: boolean;
};
