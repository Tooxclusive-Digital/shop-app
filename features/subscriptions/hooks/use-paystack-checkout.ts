import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";

// Paystack's hosted checkout, opened via expo-web-browser's in-app browser
// sheet (SFSafariViewController on iOS / Custom Tabs on Android) instead of
// a react-native-webview WebView loading admin's own /mobile-checkout page.
// That WebView flow was intermittently escaping to the system browser on
// iOS with no catchable error — this sheet isn't a WKWebView at all, so
// there's nothing for the OS to escape from. It also drops the dependency
// on admin-web being reachable from the device entirely; Paystack's own
// authorizationUrl (already returned by /transaction/initialize) is used
// directly.
const REDIRECT_URL = Linking.createURL("payment-callback");

export function getPaystackCallbackUrl() {
  return REDIRECT_URL;
}

export type PaystackCheckoutOutcome =
  | { type: "success"; reference: string }
  | { type: "cancel" };

// Matches admin-web's own polling interval (use-paystack-checkout.ts) for
// the same reason: bank transfer/USSD confirmations settle server-side
// well after the user finishes on their banking app, not instantly, so a
// much shorter interval mostly just burns data on a possibly-slow
// connection without actually resolving any sooner. Polling never stops
// on its own — it only ends when verify confirms or the user backs out.
const POLL_INTERVAL_MS = 5000;

/**
 * Opens Paystack's hosted checkout and resolves once payment is confirmed
 * or the user backs out — whichever happens first.
 *
 * Paystack's callback_url redirect is not reliable enough to depend on
 * alone: after a successful charge it shows its own "Payment successful"
 * confirmation screen and, for some payment channels, never auto-redirects
 * at all (confirmed against a real device — the sheet just sat there with
 * no redirect, even though the charge had already succeeded server-side).
 * So this races the redirect-based resolution against polling `verify`
 * directly, and closes the sheet itself the moment verify confirms —
 * instead of trusting Paystack's page to ever navigate away on its own.
 */
export async function openPaystackCheckout(
  authorizationUrl: string,
  reference: string,
  verify: (reference: string) => Promise<boolean>,
): Promise<PaystackCheckoutOutcome> {
  let settled = false;
  let pollTimer: ReturnType<typeof setTimeout> | null = null;

  const poll = new Promise<PaystackCheckoutOutcome>((resolve) => {
    const tick = async () => {
      if (settled) return;
      try {
        const confirmed = await verify(reference);
        if (confirmed) {
          settled = true;
          WebBrowser.dismissAuthSession();
          resolve({ type: "success", reference });
          return;
        }
      } catch {
        // Transient verify failures shouldn't abort the poll — Paystack's
        // webhook/charge confirmation can lag a moment behind the sheet.
      }
      pollTimer = setTimeout(tick, POLL_INTERVAL_MS);
    };
    pollTimer = setTimeout(tick, POLL_INTERVAL_MS);
  });

  // preferEphemeralSession avoids requesting Safari's shared cookie jar,
  // which is what triggers iOS's "[App] Wants to Use [domain] to Sign In"
  // prompt — a one-off checkout session has no need for SSO/shared
  // cookies, and the prompt's "Sign In" wording only confuses users here.
  const session = WebBrowser.openAuthSessionAsync(
    authorizationUrl,
    REDIRECT_URL,
    { preferEphemeralSession: true },
  ).then((result): PaystackCheckoutOutcome => {
    if (settled) return { type: "success", reference };
    settled = true;
    // The reference is already known before checkout even opens (it's
    // generated server-side at initiate time), so it's returned as-is
    // here rather than parsed back out of the redirect URL — Paystack's
    // own query param on the callback (trxref/reference) isn't reliably
    // present across every payment channel.
    return result.type === "success"
      ? { type: "success", reference }
      : { type: "cancel" };
  });

  try {
    return await Promise.race([session, poll]);
  } finally {
    settled = true;
    if (pollTimer) clearTimeout(pollTimer);
  }
}
