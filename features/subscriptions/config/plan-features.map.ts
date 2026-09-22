// features/subscriptions/config/plan-features.map.ts
export type PlanName = "Free" | "Starter" | "Growth" | "Pro" | "Enterprise";

export type PlanFeatureKey =
  | "abandonedCarts"
  | "analyticsBasic"
  | "analyticsDeep"
  | "apiAccess"
  | "barcodes"
  | "blogPosts"
  | "bookings"
  | "bundles"
  | "bulkActions"
  // The Reports hub itself, distinct from revenueReports below — see
  // FEATURE_MIN_PLAN for why they're gated differently. Missing from
  // this file until now, which meant the app's Reports nav item wasn't
  // gated as Enterprise the way admin's is.
  | "comprehensiveReports"
  | "customDomain"
  | "customOrders"
  | "customerGroups"
  | "dispatch"
  | "discountCodes"
  | "seoGeneration"
  | "emailCampaigns"
  | "facebookPixel"
  | "googleAnalytics"
  | "invoicing"
  | "multiLocation"
  | "pos"
  | "productReviews"
  | "revenueReports"
  | "sms"
  | "staffActivityLogs"
  | "subscriberManagement"
  | "taxSettings"
  | "webhooks"
  | "zohoIntegration"
  | "loyaltyProgram"
  | "paymentLinks"
  | "orders";

const PLAN_RANK: Record<PlanName, number> = {
  Free: 0,
  Starter: 1,
  Growth: 2,
  Pro: 3,
  Enterprise: 99,
};

// Self-serve tiers (Starter/Growth/Pro) are differentiated by quota, not
// features — nearly everything ships to every self-serve tier. Only the
// handful of genuinely negotiated/infrastructure items below are reserved
// for Enterprise. Mirrors backend/admin's plan-features.map.ts exactly —
// this file had drifted to the old feature-gated-by-tier model.
export const FEATURE_MIN_PLAN: Record<PlanFeatureKey, PlanName> = {
  analyticsBasic: "Starter",
  orders: "Starter",
  bookings: "Starter",
  customOrders: "Starter",
  emailCampaigns: "Starter",
  invoicing: "Starter",
  subscriberManagement: "Starter",
  taxSettings: "Starter",
  loyaltyProgram: "Starter",
  paymentLinks: "Starter",
  discountCodes: "Starter",
  seoGeneration: "Starter",
  analyticsDeep: "Starter",
  barcodes: "Starter",
  bundles: "Starter",
  bulkActions: "Starter",
  customerGroups: "Starter",
  facebookPixel: "Starter",
  googleAnalytics: "Starter",
  pos: "Starter",
  productReviews: "Starter",
  // The individual report pages (reached from Expenses on a self-serve
  // plan) still work at Starter — only the standalone hub below is
  // Enterprise.
  revenueReports: "Starter",
  sms: "Starter",
  abandonedCarts: "Starter",
  blogPosts: "Starter",
  // multiLocation is multiple warehouses within ONE store (see
  // inventory_locations.storeId on the backend — a location always
  // belongs to exactly one store), not multiple storefronts. Doesn't
  // assume a dedicated staff role the way dispatch does, so it stays
  // Starter+ like most features rather than sitting with the genuine
  // Enterprise-only group.
  multiLocation: "Starter",
  // ── Enterprise-only ─────────────────────────────────────────
  // These assume staff/scale a self-serve merchant doesn't have: dispatch
  // splits order-taking from a warehouse-handler role, staffActivityLogs
  // is an audit trail for staff you don't have yet on a solo/small team.
  dispatch: "Enterprise",
  staffActivityLogs: "Enterprise",
  // The reports hub page itself — receivables, tax and payment
  // reconciliation are desk work for a finance team, same reasoning as
  // admin's comprehensiveReports.
  comprehensiveReports: "Enterprise",
  apiAccess: "Enterprise",
  customDomain: "Enterprise",
  webhooks: "Enterprise",
  zohoIntegration: "Enterprise",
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
    // Only ever set while trialing — the backend clears it to null on
    // real activation. Distinguishes "lapsed paid subscription" (gets a
    // grace window before lockout) from "trial ran out and was never
    // converted" (no payment to catch up on — lock out immediately).
    trialEndsAt?: string | null;
  } | null,
): boolean {
  if (!subscription) return false;

  if (["active", "trialing"].includes(subscription.status)) return true;

  if (!subscription.currentPeriodEnd) return false;

  if (subscription.trialEndsAt) return false;

  return (
    Date.now() - new Date(subscription.currentPeriodEnd).getTime() <=
    GRACE_PERIOD_MS
  );
}
