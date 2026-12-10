// features/zuri/lib/admin-link-map.ts
import { router } from "expo-router";
import {
  isWebOnlyPath,
  openAdminWeb,
} from "@/features/notifications/lib/web-only-link";

/**
 * Zuri's backend replies link to ADMIN WEB paths (e.g. /sales/orders/{id},
 * /settings/tax-settings) — the model and its page reference were written
 * for the dashboard. This maps those paths onto the mobile app's routes so
 * tapped links land somewhere real instead of failing.
 *
 * Returns true when the link was handled.
 */
export function openZuriLink(url: string): boolean {
  // External links (https://...) are not admin paths — let the caller
  // fall through to the OS.
  if (/^[a-z]+:\/\//i.test(url)) return false;

  const path = url.split("?")[0].replace(/\/+$/, "");

  // Pages the app leaves to the web open there.
  if (isWebOnlyPath(path)) {
    openAdminWeb(url);
    return true;
  }

  // ── Record links (id-carrying) ──────────────────────────────
  let m = path.match(/^\/sales\/orders\/([^/]+)$/);
  if (m) return push(`/(screens)/orders/${m[1]}`);
  m = path.match(/^\/sales\/invoices\/([^/]+)$/);
  if (m) return push(`/(screens)/invoices/${m[1]}`);
  m = path.match(/^\/sales\/rfqs\/([^/]+)$/);
  if (m) return push(`/(screens)/quotes/${m[1]}`);
  m = path.match(/^\/customers\/([^/]+)$/);
  if (m) return push(`/(screens)/customers/${m[1]}`);
  m = path.match(/^\/products\/([^/]+)$/);
  if (m && !STATIC.has(path)) return push(`/(screens)/products/${m[1]}`);

  // ── Page links ──────────────────────────────────────────────
  const target = STATIC.get(path);
  if (target) return push(target);

  // Unmapped admin path: still report handled — a relative path must never
  // fall through to Linking.openURL (the OS turns it into file:/// and
  // throws). Swallowing the tap is the safe no-op.
  return true;
}

function push(route: string): boolean {
  router.push(route as never);
  return true;
}

const STATIC = new Map<string, string>([
  ["/dashboard", "/(drawer)/(tabs)"],
  // Guide `route` fields that differ from the page reference
  ["/products/bundles/new", "/(screens)/products/bundles/new"],
  ["/content/blog/new", "/(screens)/blog/create"],
  ["/products/categories/new", "/(screens)/collections"],
  ["/pickup-locations", "/(screens)/shipping/pickup"],
  ["/customiser", "/(screens)/online-store/customise"],
  ["/products", "/(drawer)/(tabs)/products"],
  ["/collections", "/(screens)/collections"],
  ["/products/bundles", "/(screens)/products/bundles"],
  ["/reviews", "/(screens)/reviews"],
  ["/barcodes", "/(screens)/products/barcodes"],
  ["/sales/orders", "/(drawer)/(tabs)/orders"],
  ["/sales/abandoned-carts", "/(screens)/abandoned-carts"],
  ["/sales/rfqs", "/(screens)/quotes"],
  ["/sales/invoices", "/(drawer)/(tabs)/invoices"],
  ["/sales/payments-received", "/(screens)/payments"],
  ["/customers", "/(drawer)/(tabs)/customers"],
  ["/inventory", "/(screens)/inventory"],
  ["/inventory/movements", "/(screens)/inventory/movements"],
  ["/inventory/transfers", "/(screens)/inventory/transfers"],
  ["/inventory/dispatches", "/(screens)/inventory/dispatches"],
  ["/analytics", "/(screens)/analytics"],
  ["/marketing/credits", "/(screens)/billing"],
  ["/loyalty", "/(screens)/loyalty"],
  ["/content/files", "/(screens)/files"],
  ["/content/blog", "/(screens)/blog"],
  ["/shipping", "/(screens)/shipping/options"],
  ["/settings/inventory/locations", "/(screens)/settings/locations"],
  ["/settings/payment-methods", "/(screens)/settings/payment-methods"],
  ["/settings/tax-settings", "/(screens)/settings/tax"],
  ["/online-store", "/(screens)/online-store/customise"],
  ["/billing", "/(screens)/billing"],
  ["/settings/profile", "/(screens)/settings/profile"],
  ["/settings/account", "/(screens)/settings/business"],
  ["/settings/access-control", "/(screens)/settings/team"],
  ["/settings/audit-logs", "/(screens)/settings/audit"],
]);
