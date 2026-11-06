import { Linking } from "react-native";

/** The admin on the web, where web-only features live. */
export const ADMIN_WEB_URL = "https://app.salescenta.com";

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
