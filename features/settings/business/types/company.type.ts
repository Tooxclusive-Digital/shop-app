export type CompanyAccount = {
  id: string;
  name: string;
  slug: string;
  legalName: string | null;
  country: string | null;
  vatNumber: string | null;
  defaultCurrency: string;
  timezone: string;
  defaultLocale: string;
  billingEmail: string | null;
  plan: string;
  trialEndsAt: string | null;
  isActive: boolean;
};
