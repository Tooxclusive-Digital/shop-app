import type { SubscriptionPlan } from "../types/subscriptions.types";

// Mirrors admin's billing-cycle.ts exactly — all four cycles the backend
// supports (backend/src/infrastructure/drizzle/schema/enum.schema.ts).
export type MobileBillingCycle = "monthly" | "quarterly" | "semiannual" | "annual";

export const BILLING_CYCLES: Record<
  MobileBillingCycle,
  { months: number; priceKey: keyof SubscriptionPlan; label: string }
> = {
  monthly: { months: 1, priceKey: "monthlyPriceNGN", label: "Monthly" },
  quarterly: { months: 3, priceKey: "quarterlyPriceNGN", label: "Quarterly" },
  semiannual: {
    months: 6,
    priceKey: "semiannualPriceNGN",
    label: "Biannually",
  },
  annual: { months: 12, priceKey: "annualPriceNGN", label: "Yearly" },
};

export const BILLING_CYCLE_ORDER: MobileBillingCycle[] = [
  "monthly",
  "quarterly",
  "semiannual",
  "annual",
];

const APPLE_PRODUCT_ID_KEY: Record<
  MobileBillingCycle,
  keyof Pick<
    SubscriptionPlan,
    | "appleMonthlyProductId"
    | "appleQuarterlyProductId"
    | "appleSemiannualProductId"
    | "appleAnnualProductId"
  >
> = {
  monthly: "appleMonthlyProductId",
  quarterly: "appleQuarterlyProductId",
  semiannual: "appleSemiannualProductId",
  annual: "appleAnnualProductId",
};

/** The App Store product ID for a plan at a given cycle, or null if unset. */
export function appleProductIdForCycle(
  plan: SubscriptionPlan,
  cycle: MobileBillingCycle,
): string | null {
  return plan[APPLE_PRODUCT_ID_KEY[cycle]];
}

const GOOGLE_BASE_PLAN_ID_KEY: Record<
  MobileBillingCycle,
  keyof Pick<
    SubscriptionPlan,
    | "googleMonthlyBasePlanId"
    | "googleQuarterlyBasePlanId"
    | "googleSemiannualBasePlanId"
    | "googleAnnualBasePlanId"
  >
> = {
  monthly: "googleMonthlyBasePlanId",
  quarterly: "googleQuarterlyBasePlanId",
  semiannual: "googleSemiannualBasePlanId",
  annual: "googleAnnualBasePlanId",
};

/**
 * The Play base plan ID for a plan at a given cycle, or null if unset.
 * Unlike Apple, this is not itself enough to purchase — Play Billing
 * additionally needs the offerToken for this base plan, discovered at
 * runtime from fetchProducts()'s subscriptionOffers (see
 * use-purchase-subscription-android.ts).
 */
export function googleBasePlanIdForCycle(
  plan: SubscriptionPlan,
  cycle: MobileBillingCycle,
): string | null {
  return plan[GOOGLE_BASE_PLAN_ID_KEY[cycle]];
}

/** Total price for one billing period, in NGN (major units). */
export function priceForCycle(
  plan: SubscriptionPlan,
  cycle: MobileBillingCycle,
): number {
  return Number(plan[BILLING_CYCLES[cycle].priceKey] ?? 0);
}

/** Effective per-month rate at a given cycle — what makes longer commitments visibly cheaper. */
export function effectiveMonthlyRate(
  plan: SubscriptionPlan,
  cycle: MobileBillingCycle,
): number {
  const total = priceForCycle(plan, cycle);
  return Math.round(total / BILLING_CYCLES[cycle].months);
}

/** % saved vs. paying monthly for the same number of months, for the savings badge. */
export function savingsPercent(
  plan: SubscriptionPlan,
  cycle: MobileBillingCycle,
): number {
  if (cycle === "monthly") return 0;
  const months = BILLING_CYCLES[cycle].months;
  const monthlyTotal = plan.monthlyPriceNGN * months;
  const cycleTotal = priceForCycle(plan, cycle);
  if (monthlyTotal <= 0 || cycleTotal <= 0) return 0;
  return Math.round(((monthlyTotal - cycleTotal) / monthlyTotal) * 100);
}
