export type AdminCustomerRow = {
  id: string;
  entityType?: "customer" | "subscriber";
  storeId?: string | null;
  displayName?: string | null;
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
};

export type CustomerDetail = {
  id: string;
  entityType?: "customer" | "subscriber";
  email: string;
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
