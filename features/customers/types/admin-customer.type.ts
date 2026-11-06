export type AdminCustomerRow = {
  id: string;
  entityType?: "customer" | "subscriber";
  storeId?: string | null;
  displayName?: string | null;
  companyName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  phone?: string | null;
  isVerified?: boolean | null;
  isActive?: boolean | null;
  marketingOptIn?: boolean | null;
  marketingStatus?: "subscribed" | "unsubscribed" | "pending" | null;
  createdAt: string;
  lastLogin?: string | null;
  lastLoginAt?: string | null;
};

export type CustomerAddress = {
  id: string;
  label: string | null;
  firstName: string | null;
  lastName: string | null;
  line1: string | null;
  line2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  phone: string | null;
  isDefaultBilling: boolean | null;
  isDefaultShipping: boolean | null;
  companyName: string | null;
  /** Attention: who the address is for ("Procurement Manager"). The
   * customer is who's billed; first/last name and company here are
   * storefront delivery fields the app no longer edits (admin #96). */
  addressee?: string | null;
};

/** The customer's email, whichever field carried it back. */
export function customerEmail(c: {
  billingEmail?: string | null;
  loginEmail?: string | null;
  email?: string | null;
}) {
  return c.loginEmail ?? c.billingEmail ?? c.email ?? "";
}

export type CustomerDetail = {
  id: string;
  entityType?: "customer" | "subscriber";
  /**
   * The detail endpoint returns no plain `email` — it selects
   * `billingEmail` (a copy of what was typed at creation) and
   * `loginEmail` (the credentials row). Both start identical, since
   * adminCreateCustomer writes the same address to each.
   *
   * Use `customerEmail()` rather than reading these directly: a merchant
   * entered one address and expects to see one.
   */
  billingEmail?: string | null;
  loginEmail?: string | null;
  /** Printed on invoices and quotes (admin #96). */
  displayName?: string | null;
  /** Printed under the name when it differs. */
  companyName?: string | null;
  taxId?: string | null;
  /** The contact person. */
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  marketingOptIn: boolean | null;
  isActive: boolean | null;
  createdAt?: string | Date | null;
  lastLogin?: string | Date | null;
  lastLoginAt?: string | Date | null;
  addresses?: CustomerAddress[];
};
