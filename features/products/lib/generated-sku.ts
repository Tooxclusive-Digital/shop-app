/**
 * Whether a SKU is the one the backend made up for a variant
 * (variants.service generateSku): the product id's first six characters,
 * the options or "VAR", then the variant id's last six, e.g.
 * "01A1E4-VAR-604B64". A merchant who never typed a SKU shouldn't be shown
 * one (docs/simple-by-default); one they typed always shows. Without the
 * variant id, any six hex characters at the end count.
 */
export function isGeneratedSku(
  sku: string | null | undefined,
  productId: string | null | undefined,
  variantId?: string | null,
): boolean {
  if (!sku || !productId) return false;
  const prefix = productId.replace(/-/g, "").slice(0, 6).toUpperCase();
  if (!sku.startsWith(`${prefix}-`)) return false;
  if (variantId) {
    const suffix = variantId.replace(/-/g, "").slice(-6).toUpperCase();
    return sku.endsWith(`-${suffix}`);
  }
  return /-[0-9A-F]{6}$/.test(sku);
}

/** The SKU worth showing: the merchant's own, else nothing. */
export function shownSku(
  sku: string | null | undefined,
  productId: string | null | undefined,
  variantId?: string | null,
): string | null {
  return sku && !isGeneratedSku(sku, productId, variantId) ? sku : null;
}
