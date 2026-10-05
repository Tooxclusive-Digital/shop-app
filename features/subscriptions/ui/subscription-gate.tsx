// features/subscriptions/ui/subscription-gate.tsx
import { useEffect } from "react";
import { useRouter, useSegments } from "expo-router";
import { useMySubscription } from "../hooks/use-my-subscription";
import { isSubscriptionUsable, isEnterprisePlan } from "../config/plan-features.map";

// Routes that must stay reachable even when the subscription isn't usable
// — otherwise a locked-out merchant has no way to fix it. Mirrors admin's
// ALWAYS_ALLOWED_PREFIXES.
const ALWAYS_ALLOWED_SEGMENTS = ["billing", "trial-ended", "subscription-lapsed"];

// The lockout screens themselves: somewhere a merchant with a usable
// subscription has no business being.
const LOCKOUT_SEGMENTS = ["trial-ended", "subscription-lapsed"];

/**
 * App-wide lockout redirect: runs as a sibling of the root Stack (not a
 * wrapper) and, when the company's subscription is expired/past its
 * grace period, sends the user to the right dedicated screen instead of
 * letting them wander a broken app. Unlike PlanGate/PlanScreenGate (which
 * gate individual plan-tier features), this ignores plan tier entirely
 * and only checks subscription status.
 *
 * Three destinations, mirroring admin's split:
 * - Never-converted trial (trialEndsAt still set) -> /trial-ended
 * - Lapsed self-serve (Starter/Growth/Pro) subscription -> /subscription-lapsed
 * - Enterprise (manually billed, no self-serve picker applies) -> /billing
 *
 * Each destination renders its own lockout content (plan picker + sign
 * out, or /billing's bank-transfer details for Enterprise) — this
 * component itself renders nothing, it only redirects. The Stack keeps
 * rendering underneath so the allowed routes stay navigable. Mount as a
 * sibling of <Stack>, only once authenticated — see app/_layout.tsx.
 */
export function SubscriptionGate() {
  // /subscriptions/me is open to every role; billing-summary needs
  // credits.read and would 403 for staff, falsely showing "suspended".
  const { data, isSuccess, isFetching } = useMySubscription();
  const router = useRouter();
  const segments = useSegments();

  const usable = isSubscriptionUsable(data);
  const isAllowedRoute = ALWAYS_ALLOWED_SEGMENTS.some((seg) =>
    segments.includes(seg as never),
  );
  const onLockoutScreen = LOCKOUT_SEGMENTS.some((seg) =>
    segments.includes(seg as never),
  );
  const isCustom = isEnterprisePlan(data?.plan?.name);
  const neverConverted = !!data?.trialEndsAt;
  const redirectTo = isCustom
    ? "/(screens)/billing"
    : neverConverted
      ? "/(screens)/trial-ended"
      : "/(screens)/subscription-lapsed";

  useEffect(() => {
    // Only an answer from the server decides. "Not loading and no error"
    // isn't one: while the persisted query cache restores on a cold start
    // (and while offline) the query is pending with isLoading false, and
    // this used to read that missing data as a lapsed subscription. The
    // root layout's old always-on redirect to the tabs hid it; without
    // that, a relaunch left everyone on the lapsed screen. Mid-refetch,
    // wait for the fresh answer rather than act on the cached one.
    if (!isSuccess || isFetching) return;

    if (usable) {
      // Never leave a usable account on a lockout screen — including
      // anyone the bug above already put there.
      if (onLockoutScreen) router.replace("/(drawer)/(tabs)");
      return;
    }
    if (isAllowedRoute) return;

    router.replace(redirectTo as any);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuccess, isFetching, isAllowedRoute, onLockoutScreen, usable, redirectTo]);

  return null;
}
