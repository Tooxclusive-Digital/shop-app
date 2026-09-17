import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { AppState, type AppStateStatus } from "react-native";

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

// After the merchant closes the sheet, verify is retried over ~12s before
// giving up — long enough to cover a bank transfer that's still settling
// (measured at ~13s on a real one), short enough not to hang the UI.
const POST_CLOSE_ATTEMPTS = 5;
const POST_CLOSE_RETRY_MS = 3000;

/**
 * Opens Paystack's hosted checkout and resolves once payment is confirmed
 * or the user backs out — whichever happens first.
 *
 * Paystack's callback_url redirect is not reliable enough to depend on
 * alone: after a successful charge it shows its own "Payment successful"
 * confirmation screen and, for some payment channels, never auto-redirects
 * at all (confirmed against a real device — the sheet just sat there with
 * no redirect, even though the charge had already succeeded server-side).
 * So resolution never trusts the sheet's own reported outcome. Whenever the
 * sheet closes — redirect, dismiss, or back button — this verifies the
 * reference against the server once and lets that decide. A background poll
 * runs alongside for the long-tail channels (bank transfer, USSD) that
 * settle while the sheet is still open, and closes the sheet itself the
 * moment verify confirms.
 */
export async function openPaystackCheckout(
  authorizationUrl: string,
  reference: string,
  verify: (reference: string) => Promise<boolean>,
): Promise<PaystackCheckoutOutcome> {
  let settled = false;
  let pollTimer: ReturnType<typeof setTimeout> | null = null;

  // Verify whenever the app comes back to the foreground.
  //
  // This is what actually covers bank transfer and USSD on Android. Those
  // channels never redirect to callback_url at all — Paystack shows account
  // details and confirms in place — so the sheet legitimately stays open and
  // the post-close verify below never gets to run. Meanwhile the timer-based
  // poll is frozen, because a Custom Tab in front suspends this JS context.
  //
  // The one moment Android reliably resumes us is a foreground transition,
  // which is exactly the bank-transfer journey: the merchant leaves for their
  // banking app to make the transfer, then comes back. Checking on that
  // transition catches the payment that both other mechanisms miss.
  let resolveForeground: (v: PaystackCheckoutOutcome) => void = () => {};
  const foreground = new Promise<PaystackCheckoutOutcome>((resolve) => {
    resolveForeground = resolve;
  });

  const checkNow = async () => {
    if (settled) return;
    try {
      const confirmed = await verify(reference);
      if (confirmed) {
        settled = true;
        WebBrowser.dismissAuthSession();
        resolveForeground({ type: "success", reference });
      }
    } catch {
      // Not settled yet — stay subscribed for the next transition.
    }
  };

  // Deliberately NOT limited to "active" — measured on a real device, Android
  // reports "background" when the Custom Tab takes over, and the return
  // transition isn't a reliable "active" either. Any state change is worth one
  // verify: it's a single cheap request, guarded by `settled`.
  const onAppStateChange = (_next: AppStateStatus) => {
    void checkNow();
  };

  const appStateSub = AppState.addEventListener("change", onAppStateChange);

  // iOS-only in practice. Measured on Android: opening the Custom Tab
  // backgrounds the app 0.2s later and this timer never fires again until the
  // sheet is dismissed — the JS context is suspended outright. So on Android
  // the sheet cannot detect settlement or close itself, and the merchant's own
  // dismissal (plus the server-side charge.success webhook) is what resolves a
  // non-redirecting channel like bank transfer. On iOS the sheet is presented
  // over the app, timers keep running, and this closes it automatically.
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
        // charge confirmation can lag a moment behind the sheet.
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
  ).then(async (result): Promise<PaystackCheckoutOutcome> => {
    if (settled) {
      return { type: "success", reference };
    }

    // Deliberately ignores `result.type`.
    //
    // It cannot distinguish "user gave up" from "user paid": on Android the
    // Custom Tab suspends this JS context while it's in front, so the poll
    // below never ticks during the part that matters, and the result comes
    // back as `dismiss` for a completed payment as readily as an abandoned
    // one. Trusting it meant a real charge resolved as `cancel` and was
    // never verified — the money arrived, the app said nothing.
    //
    // The reference is known before checkout even opens (generated
    // server-side at initiate time), so the honest check is to just ask:
    // one verify against the server, whatever the sheet claims happened.
    // Retried, not asked once. Bank transfer settles asynchronously: Paystack
    // shows its success screen the moment the transfer is initiated, so a
    // merchant who closes the sheet immediately can arrive here while the
    // charge is still pending. A single check would report "not confirmed"
    // for a payment that lands a few seconds later — measured at ~13s on a
    // real transfer — which reads as a failure for money that did arrive.
    for (let attempt = 0; attempt < POST_CLOSE_ATTEMPTS; attempt += 1) {
      if (attempt > 0) {
        await new Promise((r) => setTimeout(r, POST_CLOSE_RETRY_MS));
      }
      try {
        const confirmed = await verify(reference);
        if (confirmed) {
          settled = true;
          return { type: "success", reference };
        }
      } catch {
        // Keep retrying — a pending transfer throws here just like a
        // genuinely failed one, and only time tells them apart.
      }
    }

    // Still unconfirmed after the retry window. Treated as "not paid" for
    // the UI's purposes only — the backend's charge.success webhook remains
    // the backstop that settles it server-side either way.
    settled = true;
    return { type: "cancel" };
  });

  try {
    const outcome = await Promise.race([session, poll, foreground]);
    return outcome;
  } finally {
    settled = true;
    if (pollTimer) clearTimeout(pollTimer);
    appStateSub.remove();
  }
}
