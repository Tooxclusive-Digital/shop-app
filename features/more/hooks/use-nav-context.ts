import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthStore } from "@/shared/store/auth-store";
import type { PluginKey } from "../types/plugin.type";

/** Mirrors backend's NavContext (src/domains/nav/nav.service.ts) — same
 * shape admin's useNavContext reads. */
export type NavContext = {
  plan: {
    name: string | null;
    status: string | null;
    trialEndsAt: string | null;
    currentPeriodEnd: string | null;
  };
  bookingsEnabled: boolean;
  plugins: Record<PluginKey, boolean>;
  capabilities: {
    hasProducts: boolean;
    hasMultipleLocations: boolean;
    /** Has sold at a till (web till or POS app). Missing from older
     * backends, which counts as yes. */
    hasPosSales?: boolean;
  };
};

export const NAV_CONTEXT_KEY = ["nav", "context"] as const;

/**
 * Everything the drawer needs to decide what to show, in one call —
 * same endpoint and same reasoning as admin's useNavContext: plan,
 * bookings, plugins and per-company capabilities used to come from
 * separate requests (useMySubscription covered plan/bookings; plugins
 * had no reader on mobile at all), so a plugin turned off in admin had
 * nothing on mobile to hide it — the drawer showed every item
 * regardless of what the merchant had actually turned on.
 *
 * Badge counts (pending dispatches, etc.) stay on their own hooks —
 * they're store-scoped and change as orders arrive, where this changes
 * rarely and belongs to the company.
 */
export function useNavContext() {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();
  return useQuery({
    queryKey: NAV_CONTEXT_KEY,
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<NavContext> => {
      const res = await axios.get("/api/nav");
      return res.data.data ?? res.data;
    },
    // Plan, plugins and capabilities change when the merchant changes
    // them, not on a timer — and the mutations that change them
    // invalidate this key directly on the admin side. Mobile has no
    // mutation of its own that would invalidate this, so a plugin
    // toggled in admin picks up here within this window rather than
    // instantly — acceptable for a nav that already rechecks on every
    // app foreground (react-query's default refetch-on-focus).
    staleTime: 5 * 60 * 1000,
  });
}
