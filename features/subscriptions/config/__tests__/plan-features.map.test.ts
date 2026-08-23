import {
  planHasFeature,
  isEnterprisePlan,
  describeRequiredPlan,
  isSubscriptionUsable,
  ENTERPRISE_PLAN_NAME,
} from "../plan-features.map";

describe("planHasFeature", () => {
  it("grants a Starter feature to Starter and above, denies it to Free", () => {
    expect(planHasFeature("Free", "analyticsBasic")).toBe(false);
    expect(planHasFeature("Starter", "analyticsBasic")).toBe(true);
    expect(planHasFeature("Enterprise", "analyticsBasic")).toBe(true);
  });

  it("denies a Starter feature to Free", () => {
    expect(planHasFeature("Free", "bookings")).toBe(false);
  });

  it("grants a Starter feature to Starter and above", () => {
    expect(planHasFeature("Starter", "bookings")).toBe(true);
    expect(planHasFeature("Growth", "bookings")).toBe(true);
    expect(planHasFeature("Pro", "bookings")).toBe(true);
  });

  it("denies an Enterprise-only feature to every self-serve tier", () => {
    expect(planHasFeature("Starter", "apiAccess")).toBe(false);
    expect(planHasFeature("Growth", "apiAccess")).toBe(false);
    expect(planHasFeature("Pro", "apiAccess")).toBe(false);
  });

  it("grants an Enterprise-only feature to Enterprise", () => {
    expect(planHasFeature("Enterprise", "apiAccess")).toBe(true);
  });

  it("grants a Starter feature to every self-serve tier (quota, not features, differentiates them)", () => {
    expect(planHasFeature("Starter", "barcodes")).toBe(true);
    expect(planHasFeature("Growth", "barcodes")).toBe(true);
    expect(planHasFeature("Pro", "barcodes")).toBe(true);
  });

  it("treats an unrecognized plan name as rank 0 (Free) — below every self-serve feature", () => {
    expect(planHasFeature("NotAPlan", "analyticsBasic")).toBe(false);
    expect(planHasFeature("NotAPlan", "bookings")).toBe(false);
  });
});

describe("isEnterprisePlan", () => {
  it("returns true only for the Enterprise plan name", () => {
    expect(isEnterprisePlan(ENTERPRISE_PLAN_NAME)).toBe(true);
    expect(isEnterprisePlan("Enterprise")).toBe(true);
  });

  it("returns false for other plans", () => {
    expect(isEnterprisePlan("Pro")).toBe(false);
  });

  it("returns false for null/undefined", () => {
    expect(isEnterprisePlan(null)).toBe(false);
    expect(isEnterprisePlan(undefined)).toBe(false);
  });
});

describe("describeRequiredPlan", () => {
  it("appends 'or higher' for non-Enterprise plans", () => {
    expect(describeRequiredPlan("Pro")).toBe("Pro plan or higher");
  });

  it("does not append 'or higher' for Enterprise", () => {
    expect(describeRequiredPlan("Enterprise")).toBe("Enterprise plan");
  });
});

describe("isSubscriptionUsable", () => {
  it("returns false for a null/undefined subscription", () => {
    expect(isSubscriptionUsable(null)).toBe(false);
    expect(isSubscriptionUsable(undefined)).toBe(false);
  });

  it("returns true for an active subscription regardless of period end", () => {
    expect(
      isSubscriptionUsable({ status: "active", currentPeriodEnd: null }),
    ).toBe(true);
  });

  it("returns true for a trialing subscription", () => {
    expect(
      isSubscriptionUsable({ status: "trialing", currentPeriodEnd: null }),
    ).toBe(true);
  });

  it("returns false for a lapsed status with no currentPeriodEnd", () => {
    expect(
      isSubscriptionUsable({ status: "past_due", currentPeriodEnd: null }),
    ).toBe(false);
  });

  it("returns true within the 8-day grace period after period end", () => {
    const fourDaysAgo = new Date(
      Date.now() - 4 * 24 * 60 * 60 * 1000,
    ).toISOString();
    expect(
      isSubscriptionUsable({
        status: "past_due",
        currentPeriodEnd: fourDaysAgo,
      }),
    ).toBe(true);
  });

  it("returns false once the grace period has elapsed", () => {
    const tenDaysAgo = new Date(
      Date.now() - 10 * 24 * 60 * 60 * 1000,
    ).toISOString();
    expect(
      isSubscriptionUsable({
        status: "past_due",
        currentPeriodEnd: tenDaysAgo,
      }),
    ).toBe(false);
  });

  it("is inclusive at exactly the grace-period boundary", () => {
    const exactlyEightDaysAgo = new Date(
      Date.now() - 8 * 24 * 60 * 60 * 1000,
    ).toISOString();
    expect(
      isSubscriptionUsable({
        status: "past_due",
        currentPeriodEnd: exactlyEightDaysAgo,
      }),
    ).toBe(true);
  });

  it("denies grace period to a never-converted expired trial (trialEndsAt still set)", () => {
    const fourDaysAgo = new Date(
      Date.now() - 4 * 24 * 60 * 60 * 1000,
    ).toISOString();
    expect(
      isSubscriptionUsable({
        status: "expired",
        currentPeriodEnd: fourDaysAgo,
        trialEndsAt: fourDaysAgo,
      }),
    ).toBe(false);
  });

  it("still grants grace period to a lapsed PAID subscription (trialEndsAt cleared)", () => {
    const fourDaysAgo = new Date(
      Date.now() - 4 * 24 * 60 * 60 * 1000,
    ).toISOString();
    expect(
      isSubscriptionUsable({
        status: "past_due",
        currentPeriodEnd: fourDaysAgo,
        trialEndsAt: null,
      }),
    ).toBe(true);
  });
});
