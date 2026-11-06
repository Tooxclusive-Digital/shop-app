import { Platform } from "react-native";
import Constants from "expo-constants";

/** This build's version, e.g. "1.2.0". */
export const APP_VERSION = Constants.expoConfig?.version ?? "unknown";

/**
 * Sent with every request from the phone apps, so the backend can tell
 * this build from older ones. Builds without it (1.1.1 and earlier) still
 * get the backend's stand-ins, such as the customer put into an order's
 * address; builds with it read the real fields
 * (docs/app-next-release/plan.md, Phase 0).
 *
 * Not on web: browsers already count as the admin there, and a custom
 * header would trip the backend's CORS check.
 */
export const APP_VERSION_HEADERS: Record<string, string> =
  Platform.OS === "web" ? {} : { "X-App-Version": APP_VERSION };
