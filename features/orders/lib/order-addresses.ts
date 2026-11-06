import type {
  OrderAddress,
  OrderCustomer,
  OrderWithItems,
} from "../types/order.type";

/**
 * The backend's stand-in for 1.1.1 builds: an order with no address but a
 * customer comes back with the customer's name, phone and email put into
 * shippingAddress (address1 / city), since that app shows nothing else
 * (docs/app-next-release/order-customer-without-address.md). This build
 * shows the customer in its own section, so the stand-in isn't an
 * address.
 *
 * Remove once the backend stops sending it to builds with X-App-Version
 * (after this update is live).
 */
export function isCustomerStandIn(
  address: OrderAddress | null | undefined,
  customer: OrderCustomer | null | undefined,
): boolean {
  if (!address || !customer) return false;
  if (address.country) return false;
  const line = address.address1 ?? null;
  return (
    line != null &&
    (line === customer.phone || line === customer.email) &&
    !address.customerAddressId
  );
}

/**
 * The addresses to show on an order: its own, or else the customer's
 * saved defaults. Billing falls back to shipping, as on admin. Contact
 * details are never an address: they're in the Customer section.
 */
export function orderAddresses(order: OrderWithItems): {
  shipping: OrderAddress | null;
  billing: OrderAddress | null;
  fromCustomer: boolean;
} {
  const customer = order.customer ?? null;
  const ownShipping = isCustomerStandIn(order.shippingAddress, customer)
    ? null
    : ((order.shippingAddress as OrderAddress | null) ?? null);
  const ownBilling = (order.billingAddress as OrderAddress | null) ?? null;

  if (ownShipping || ownBilling) {
    return {
      shipping: ownShipping,
      billing: ownBilling ?? ownShipping,
      fromCustomer: false,
    };
  }

  const shipping = customer?.defaultShippingAddress ?? null;
  const billing = customer?.defaultBillingAddress ?? shipping;
  return { shipping, billing, fromCustomer: !!(shipping || billing) };
}

/** The customer's name as a person would read it. */
export function customerName(customer: OrderCustomer): string | null {
  const full = [customer.firstName, customer.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return customer.displayName?.trim() || full || customer.companyName || null;
}
