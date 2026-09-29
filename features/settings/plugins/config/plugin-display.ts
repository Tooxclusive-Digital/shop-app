import type { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { PluginKey } from "@/features/more/types/plugin.type";

/**
 * How each plugin looks on the Plugins screen.
 *
 * Kept out of the registry response, same as admin: the backend owns
 * what a plugin IS and whether it can be turned off; an icon and a
 * colour are presentation. Mobile's palette (shared/constants/colors.ts)
 * is much smaller than admin's nine-hue OKLCH set — five named colours,
 * reused across icon-tile stat cards elsewhere in Analytics — so this
 * reuses those rather than inventing new tokens for one screen.
 */
export type PluginDisplay = {
  icon: keyof typeof Feather.glyphMap;
  color: string;
};

export const PLUGIN_DISPLAY: Record<PluginKey, PluginDisplay> = {
  barcodes: { icon: "grid", color: Colors.primary },
  bundles: { icon: "box", color: Colors.chart2 },
  loyalty: { icon: "gift", color: Colors.success },
  payment_links: { icon: "link", color: Colors.warning },
  campaigns: { icon: "radio", color: Colors.info },
  blog: { icon: "book-open", color: Colors.primary },
  invoicing: { icon: "file-text", color: Colors.success },
  abandoned_carts: { icon: "shopping-cart", color: Colors.warning },
};
