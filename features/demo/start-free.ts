import { Linking, Platform } from "react-native";
import { SIGNUP_URL } from "./is-demo";

/** The listings the landing page's store badges link to. */
const APP_STORE_URL = "https://apps.apple.com/app/id6802128175";
const ANDROID_PACKAGE = "com.salescenta.app";

/**
 * "Start free" in the demo. On a phone, into the SalesCenta app:
 * - Android: Chrome opens the app if it's installed, and its Play Store
 *   page if not (an intent: link naming the package).
 * - iPhone and iPad: the App Store page, which says Open when the app is
 *   installed and Get when it isn't. A web page can't open an iOS app
 *   directly without Universal Links, which the app doesn't have, and
 *   trying its salescenta:// scheme shows an error when it isn't installed.
 * Anywhere else (a desktop browser): sign-up on the web dashboard, in a
 * new tab so the demo stays open.
 */
export function startFree() {
  if (Platform.OS === "web") {
    const ua = navigator.userAgent;
    if (/android/i.test(ua)) {
      window.location.href = `intent://#Intent;scheme=salescenta;package=${ANDROID_PACKAGE};end`;
      return;
    }
    // iPadOS Safari calls itself a Mac; the touch screen gives it away.
    const isIOS =
      /iphone|ipad|ipod/i.test(ua) ||
      (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    if (isIOS) {
      window.location.href = APP_STORE_URL;
      return;
    }
  }
  void Linking.openURL(SIGNUP_URL);
}
