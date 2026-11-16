import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { useRootNavigationState, useRouter, useSegments } from "expo-router";
import { useAuthStore } from "@/shared/store/auth-store";

/** Tabs that share their path with a stacked screen of the same name. */
const TABS = new Set(["products", "customers", "analytics", "invoices"]);

/**
 * On the web (the public demo) a visit can start from any address: a
 * reload, or a pasted link. A phone never starts mid-stack, so on the web:
 * - a tab's address opens the tab. /products and /customers are also
 *   stacked screens, and a fresh load picks those: no tab bar, and a back
 *   arrow with nothing behind it;
 * - any other stacked screen opens Home instead, for the same reason.
 * Once, on arrival. Mount once, beside AuthRedirect, which handles
 * signed-out visitors and setup.
 */
export function WebEntryRedirect() {
  const router = useRouter();
  const segments = useSegments() as string[];
  const navReady = !!useRootNavigationState()?.key;
  const status = useAuthStore((s) => s.status);
  const checked = useRef(false);

  useEffect(() => {
    if (Platform.OS !== "web" || checked.current) return;
    if (!navReady || status !== "authenticated") return;
    checked.current = true;

    if (segments[0] !== "(screens)" || segments.includes("setup")) return;
    if (segments.length === 2 && TABS.has(segments[1])) {
      router.replace(`/(drawer)/(tabs)/${segments[1]}` as never);
    } else {
      router.replace("/(drawer)/(tabs)");
    }
  }, [navReady, status, segments, router]);

  return null;
}
