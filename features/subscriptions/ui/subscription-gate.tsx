// features/subscriptions/ui/subscription-gate.tsx
import { useEffect } from "react";
import { useRouter, useSegments } from "expo-router";
import { useMySubscription } from "../hooks/use-my-subscription";
import { isSubscriptionUsable, isEnterprisePlan } from "../config/plan-features.map";

// Routes that must stay reachable even when the subscription isn't usable
// — otherwise a locked-out merchant has no way to fix it. Mirrors admin's
// ALWAYS_ALLOWED_PREFIXES.
const ALWAYS_ALLOWED_SEGMENTS = ["billing", "trial-ended", "subscription-lapsed"];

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
  const { data, isLoading, isError } = useMySubscription();
  const router = useRouter();
  const segments = useSegments();

  const usable = isSubscriptionUsable(data);
  const isAllowedRoute = ALWAYS_ALLOWED_SEGMENTS.some((seg) =>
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
    if (isLoading || isError) return;
    if (isAllowedRoute) return;
    if (usable) return;

    router.replace(redirectTo as any);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, isError, isAllowedRoute, usable, redirectTo]);

  return null;
}
