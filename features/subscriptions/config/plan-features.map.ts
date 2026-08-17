// features/subscriptions/config/plan-features.map.ts
export type PlanName = "Free" | "Starter" | "Growth" | "Pro" | "Enterprise";

export type PlanFeatureKey =
  | "loyaltyProgram"
  | "abandonedCarts"
  | "advancedShipping"
  | "analyticsBasic"
  | "analyticsDeep"
  | "apiAccess"
  | "barcodes"
  | "blogPosts"
  | "bookings"
  | "bulkActions"
  | "bundles"
  | "customDomain"
  | "customOrders"
  | "customerGroups"
  | "dispatch"
  | "discountCodes"
  | "emailCampaigns"
  | "facebookPixel"
  | "googleAnalytics"
  | "invoicing"
  | "multiLocation"
  | "pos"
  | "productReviews"
  | "revenueReports"
  | "seoGeneration"
  | "shippingIntegrations"
  | "shippingZones"
  | "sms"
  | "staffActivityLogs"
  | "subscriberManagement"
  | "taxSettings"
  | "webhooks"
  | "zohoIntegration";

const PLAN_RANK: Record<PlanName, number> = {
  Free: 0,
  Starter: 1,
  Growth: 2,
  Pro: 3,
  Enterprise: 99,
};

export const FEATURE_MIN_PLAN: Record<PlanFeatureKey, PlanName> = {
  // ── Free ──────────────────────────────────────────────────
  analyticsBasic: "Free",
  // ── Starter ───────────────────────────────────────────────
  bookings: "Starter",
  customOrders: "Starter",
  emailCampaigns: "Starter",
  shippingZones: "Starter",
  subscriberManagement: "Starter",
  taxSettings: "Starter",
  // ── Growth ────────────────────────────────────────────────
  analyticsDeep: "Growth",
  barcodes: "Growth",
  bulkActions: "Growth",
  bundles: "Growth",
  customerGroups: "Growth",
  facebookPixel: "Growth",
  googleAnalytics: "Growth",
  multiLocation: "Growth",
  pos: "Growth",
  productReviews: "Growth",
  revenueReports: "Growth",
  seoGeneration: "Growth",
  shippingIntegrations: "Growth",
  sms: "Growth",
  staffActivityLogs: "Growth",
  discountCodes: "Growth",
  // ── Pro ───────────────────────────────────────────────────
  loyaltyProgram: "Growth",
  abandonedCarts: "Pro",
  advancedShipping: "Pro",
  apiAccess: "Pro",
  blogPosts: "Pro",
  customDomain: "Pro",
  invoicing: "Pro",
  webhooks: "Pro",
  zohoIntegration: "Pro",
  dispatch: "Pro",
};

export function planHasFeature(
  planName: string,
  feature: PlanFeatureKey,
): boolean {
  const userRank = PLAN_RANK[planName as PlanName] ?? 0;
  const requiredRank = PLAN_RANK[FEATURE_MIN_PLAN[feature]];
  return userRank >= requiredRank;
}

/**
 * Single source of truth for the enterprise/top-tier plan name, mirroring
 * admin's plan-tier.ts. Enterprise plans are billed manually — there's no
 * Paystack self-checkout for them.
 */
export const ENTERPRISE_PLAN_NAME = "Enterprise" as const;

export function isEnterprisePlan(planName: string | null | undefined): boolean {
  return planName === ENTERPRISE_PLAN_NAME;
}

// Mirrors admin's plan-features.map.ts describeRequiredPlan.
export function describeRequiredPlan(planName: PlanName): string {
  const isTopTier = planName === ENTERPRISE_PLAN_NAME;
  return isTopTier ? `${planName} plan` : `${planName} plan or higher`;
}

/**
 * Mirrors the bank block already sent in the invoice/past-due emails and
 * shown on web admin (admin: config/plan-tier.ts).
 */
export const ENTERPRISE_BANK_DETAILS = {
  bank: "Guaranty Trust Bank",
  branch: "Allen Avenue Ikeja",
  accountName: "TOOXCLUSIVE NIGERIA LIMITED",
  accountNumber: "0156675553",
  tin: "17811613-0",
} as const;

// ── Subscription status/grace-period gate ────────────────────
// Mirrors the backend PlanGuard's grace window (see plan.guard.ts)
// and the web admin's identical helper — single source of truth
// for what "usable" means across every client.
const GRACE_PERIOD_MS = 8 * 24 * 60 * 60 * 1000;

export function isSubscriptionUsable(
  subscription?: {
    status: string;
    currentPeriodEnd: string | null;
  } | null,
): boolean {
  if (!subscription) return false;

  if (["active", "trialing"].includes(subscription.status)) return true;

  if (!subscription.currentPeriodEnd) return false;

  return (
    Date.now() - new Date(subscription.currentPeriodEnd).getTime() <=
    GRACE_PERIOD_MS
  );
}
