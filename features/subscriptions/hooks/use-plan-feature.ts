// features/subscriptions/hooks/use-plan-feature.ts
import { useAuthStore } from "@/shared/store/auth-store";
import { useMySubscription } from "./use-my-subscription";
import { useStores } from "@/shared/hooks/use-stores";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  planHasFeature,
  isSubscriptionUsable,
  FEATURE_MIN_PLAN,
  type PlanFeatureKey,
} from "../config/plan-features.map";

export function usePlanFeature(feature: PlanFeatureKey) {
  const { session } = useAuthStore();
  // /subscriptions/me is open to every role — billing-summary needs
  // credits.read and would 403 for staff, locking all plan features.
  const { data: subscription, isLoading } = useMySubscription();

  // No session yet — treat as no access
  if (!session?.backendTokens?.accessToken) {
    return {
      hasAccess: false,
      isLoading,
      currentPlan: "Free",
      requiredPlan: FEATURE_MIN_PLAN[feature],
      isTrialing: false,
    };
  }

  // Trial gets everything
  if (subscription?.status === "trialing") {
    return {
      hasAccess: true,
      isLoading,
      currentPlan: subscription.plan?.name ?? "Free",
      requiredPlan: FEATURE_MIN_PLAN[feature],
      isTrialing: true,
    };
  }

  const planName = subscription?.plan?.name ?? "Free";

  return {
    hasAccess:
      isSubscriptionUsable(subscription) && planHasFeature(planName, feature),
    isLoading,
    currentPlan: planName,
    requiredPlan: FEATURE_MIN_PLAN[feature],
    isTrialing: false,
  };
}

/** Whether the store picked in the switcher takes bookings, as admin
 * #106 (backend #143): bookings are per store, not per company, so a
 * company with a salon and a shop sees Bookings only in the salon. The
 * plan still has to include the "bookings" feature (usePlanFeature). */
export function useBookingsEnabled() {
  const { activeStoreId } = useStoreScope();
  const { stores, isLoading } = useStores();
  const store = stores.find((s) => s.id === activeStoreId);
  return {
    bookingsEnabled: store?.bookingsEnabled === true,
    isLoading: isLoading || !activeStoreId,
  };
}
