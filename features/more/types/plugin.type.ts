// Must match backend's PLUGIN_REGISTRY
// (src/domains/company-settings/plugins.registry.ts) — mirrors admin's
// features/settings/plugins/types/plugin.type.ts exactly.
export type PluginKey =
  | "barcodes"
  | "bundles"
  | "loyalty"
  | "payment_links"
  | "campaigns"
  | "blog"
  | "invoicing"
  | "abandoned_carts";

// The Plugins screen's row shape, from GET /api/company-settings/plugins
// — same fields admin's PluginRow carries. The drawer's own gating only
// ever needs PluginKey above; this is for the management screen itself.
export type PluginRow = {
  key: PluginKey;
  label: string;
  description: string;
  enabled: boolean;
  /** How many things would break if this were turned off right now. */
  inUseCount: number;
  canDisable: boolean;
  /** Why it cannot be turned off, phrased for a merchant. Null when it can. */
  inUseReason: string | null;
};
