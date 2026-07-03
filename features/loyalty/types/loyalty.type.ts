export type LoyaltySettings = {
  id: string;
  companyId: string;
  enabled: boolean;
  earnRate: number;
  earnAmount: number;
  pointValueMinor: number;
  minRedemptionPoints: number;
  createdAt: string;
  updatedAt: string;
};

export type LoyaltyBalance = {
  points: number;
  lifetimeEarned: number;
  valueMinor: number;
  valueMajor: number;
};

export type LoyaltyLedgerEntry = {
  id: string;
  customerId: string;
  points: number;
  type: 'earn' | 'redeem' | 'adjust';
  referenceId: string | null;
  referenceType: 'order' | 'manual' | null;
  note: string | null;
  createdAt: string;
};

export type TopCustomer = {
  customerId: string;
  points: number;
  lifetimeEarned: number;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
};
