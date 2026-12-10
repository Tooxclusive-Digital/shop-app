import { Linking } from "react-native";

/** The admin on the web, where web-only features live. */
export const ADMIN_WEB_URL = "https://app.salescenta.com";

/**
 * Admin pages the app leaves to the web, by path prefix: Follow-ups
 * (agreed 2026-11-05), and Campaigns and Deliveries (2026-12-10).
 * Campaigns are built in the web's drag-and-drop email builder, which
 * the app's own builder could only overwrite.
 */
export const WEB_ONLY_PATHS = [
  "/marketing/campaigns",
  "/sales/pipeline",
  "/sales/follow-ups",
  "/sales/activities",
  "/deliveries",
];

export function isWebOnlyPath(path: string): boolean {
  return WEB_ONLY_PATHS.some((p) => path === p || path.startsWith(p + "/"));
}

/** Opens an admin page (a path such as "/marketing/campaigns") in the browser. */
export function openAdminWeb(path: string): void {
  void Linking.openURL(`${ADMIN_WEB_URL}${path}`);
}

/**
 * Where a notification about a web-only feature opens: Follow-ups has no
 * screens in the app (web-only, agreed 2026-11-05), so its notifications
 * open the admin page admin's own bell would (notification-route.ts).
 * Null for everything the app handles itself.
 */
export function webOnlyNotificationUrl(
  type: string | undefined,
  data: Record<string, unknown> | undefined,
): string | null {
  switch (type) {
    // The 8:00 summary.
    case "follow_ups_due":
      return `${ADMIN_WEB_URL}/sales/follow-ups`;
    // A deal or a follow-up made yours: the deal. A bulk hand-over has
    // no one deal, so it lands on the board.
    case "added_to_deal":
    case "follow_up_assigned":
    case "deals_needed_soon": {
      const dealId = data?.dealId as string | undefined;
      return dealId
        ? `${ADMIN_WEB_URL}/sales/pipeline/${dealId}`
        : `${ADMIN_WEB_URL}/sales/pipeline`;
    }
    // Deliveries are run on the web (2026-12-10): the delivery itself, as
    // admin's bell opens it.
    case "delivery_new":
    case "delivery_ready":
    case "delivery_dispatch":
    case "delivery_assigned":
    case "delivery_failed":
    case "delivery_flagged":
    case "delivery_cancelled": {
      const deliveryId = data?.deliveryId as string | undefined;
      return deliveryId
        ? `${ADMIN_WEB_URL}/deliveries/${deliveryId}`
        : `${ADMIN_WEB_URL}/deliveries`;
    }
    default:
      return null;
  }
}

/** Opens it in the phone's browser, where they're signed in to the admin.
 * True when the notification was one of these. */
export function openWebOnlyNotification(
  type: string | undefined,
  data: Record<string, unknown> | undefined,
): boolean {
  const url = webOnlyNotificationUrl(type, data);
  if (!url) return false;
  void Linking.openURL(url);
  return true;
}
