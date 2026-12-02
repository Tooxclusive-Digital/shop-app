/** One item picked for a bundle line: "Luxe Sheet – Queen / White ×2". */
export type BundlePick = {
  name: string;
  variant: string | null;
  quantity: number;
};

/** The items picked for a bundle line (metadata.bundleSelections), if it is one. */
export function bundlePicksOf(metadata: unknown): BundlePick[] {
  const picks = (metadata as { bundleSelections?: unknown } | null | undefined)
    ?.bundleSelections;
  if (!Array.isArray(picks) || !picks.length) return [];
  return picks.map((raw) => {
    const p = (raw ?? {}) as Record<string, unknown>;
    const variant = p.variantTitle ? String(p.variantTitle) : "";
    return {
      name: String(p.componentName ?? "Item"),
      variant: variant && !/^default/i.test(variant) ? variant : null,
      quantity: Number(p.quantity ?? 1) || 1,
    };
  });
}

export function bundlePickLabel(p: BundlePick): string {
  return `${p.name}${p.variant ? ` – ${p.variant}` : ""}${p.quantity > 1 ? ` ×${p.quantity}` : ""}`;
}
