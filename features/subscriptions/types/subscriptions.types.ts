// features/subscriptions/types/subscriptions.types.ts
export type SubscriptionStatus =
  | "trialing"
  | "active"
  | "past_due"
  | "cancelled"
  | "expired";

/** Mirrors backend's billing_cycle enum (enum.schema.ts) — all four, not
 * just the two the plan toggle used to offer: a merchant on quarterly or
 * semiannual was typed as something they are not. */
export type BillingCycle =
  | "monthly"
  | "quarterly"
  | "semiannual"
  | "annual";

export type TopupStatus = "pending" | "paid" | "failed" | "refunded";

export type PlanFeatures = {
  maxStores: number;
  maxTeamMembers: number;
  sms: boolean;
  emailCampaigns: boolean;
  analytics: boolean;
  analyticsRetentionDays: number;
  customDomain: boolean;
  prioritySupport: boolean;
};

export type SubscriptionPlan = {
  id: string;
  name: string;
  description: string | null;
  monthlyPriceNGN: number;
  quarterlyPriceNGN: number;
  semiannualPriceNGN: number;
  annualPriceNGN: number;
  monthlyCredits: number;
  features: PlanFeatures;
  paystackMonthlyPlanCode: string | null;
  paystackAnnualPlanCode: string | null;
  appleMonthlyProductId: string | null;
  appleQuarterlyProductId: string | null;
  appleSemiannualProductId: string | null;
  appleAnnualProductId: string | null;
  // Google issues one shared product ID per tier — the base plan ID is
  // what actually identifies the billing cycle (unlike Apple, which has
  // a distinct product ID per cycle). See backend's
  // SubscriptionPlansService.getByGoogleProductId for the same split.
  googleProductId: string | null;
  googleMonthlyBasePlanId: string | null;
  googleQuarterlyBasePlanId: string | null;
  googleSemiannualBasePlanId: string | null;
  googleAnnualBasePlanId: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type CompanySubscription = {
  id: string;
  companyId: string;
  planId: string;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  trialEndsAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  paystackCustomerCode: string | null;
  paystackSubscriptionCode: string | null;
  paystackEmailToken: string | null;
  bookingsEnabled: boolean | null;
  createdAt: string;
  updatedAt: string;
  plan: SubscriptionPlan;
};

export type CreditBundle = {
  credits: number;
  amountNGN: number;
  label: string;
};

export type CreditTopupRequest = {
  id: string;
  companyId: string;
  credits: number;
  amountNGN: number;
  status: TopupStatus;
  paystackReference: string;
  paystackAccessCode: string | null;
  paidAt: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
};

// features/subscriptions/types/subscriptions.types.ts — add
export type SubscriptionInvoiceType = "subscription" | "credit_topup";
export type SubscriptionInvoiceStatus = "paid" | "failed" | "refunded";

export type SubscriptionInvoice = {
  id: string;
  companyId: string;
  subscriptionId: string | null;
  topupRequestId: string | null;
  type: SubscriptionInvoiceType;
  status: SubscriptionInvoiceStatus;
  amountNGN: number;
  paystackReference: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
};
