// features/subscriptions/hooks/use-plan-feature.ts
import { useAuthStore } from "@/shared/store/auth-store";
import { useBillingSummary } from "./use-billing-summary";
import {
  planHasFeature,
  FEATURE_MIN_PLAN,
  type PlanFeatureKey,
} from "../config/plan-features.map";

export function usePlanFeature(feature: PlanFeatureKey) {
  const { session } = useAuthStore();
  const { data, isLoading } = useBillingSummary();
  const subscription = data?.subscription;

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
      currentPlan: subscription.plan.name,
      requiredPlan: FEATURE_MIN_PLAN[feature],
      isTrialing: true,
    };
  }

  const planName = subscription?.plan.name ?? "Free";
  const isActive = ["active", "trialing"].includes(
    subscription?.status ?? "",
  );

  const isInGracePeriod =
    !!subscription?.currentPeriodEnd &&
    Date.now() - new Date(subscription.currentPeriodEnd).getTime() <=
      10 * 24 * 60 * 60 * 1000;

  return {
    hasAccess: (isActive || isInGracePeriod) && planHasFeature(planName, feature),
    isLoading,
    currentPlan: planName,
    requiredPlan: FEATURE_MIN_PLAN[feature],
    isTrialing: false,
  };
}
