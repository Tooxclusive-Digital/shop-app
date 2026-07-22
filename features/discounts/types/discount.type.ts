export type DiscountType = "percentage" | "fixed" | "free_shipping";
export type DiscountEligibility = "all" | "first_time_customer";
export type DiscountStatusFilter = "active" | "inactive" | "all";

export type DiscountCode = {
  id: string;
  storeId: string;
  code: string;
  description?: string | null;

  type: DiscountType;
  value?: number | string | null;
  currency?: string;

  minimumPurchaseAmount?: number | string | null;
  maxDiscountAmount?: number | string | null;

  usageLimitTotal?: number | null;
  usageLimitPerCustomer: number;
  timesRedeemed: number;

  eligibility: DiscountEligibility;

  startsAt?: string | null;
  endsAt?: string | null;
  isActive: boolean;

  createdAt?: string;
  updatedAt?: string;
};

export type CreateDiscountCodePayload = {
  storeId: string;
  code: string;
  description?: string | null;
  type: DiscountType;
  value?: number;
  minimumPurchaseAmount?: number;
  maxDiscountAmount?: number;
  usageLimitTotal?: number;
  usageLimitPerCustomer?: number;
  eligibility?: DiscountEligibility;
  startsAt?: string;
  endsAt?: string;
  isActive?: boolean;
};

export type UpdateDiscountCodePayload = Partial<
  Omit<CreateDiscountCodePayload, "storeId">
>;
