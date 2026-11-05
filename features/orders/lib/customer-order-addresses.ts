import {
  customerEmail,
  type CustomerAddress,
  type CustomerDetail,
} from "@/features/customers/types/admin-customer.type";

/** A saved customer address in the shape orders store, as admin writes it. */
function toOrderAddress(addr: CustomerAddress, email?: string | null) {
  return {
    customerAddressId: addr.id,
    label: addr.label,
    firstName: addr.firstName,
    lastName: addr.lastName,
    email: email || null,
    phone: addr.phone,
    address1: addr.line1,
    address2: addr.line2,
    city: addr.city,
    state: addr.state,
    postalCode: addr.postalCode,
    country: addr.country,
  };
}

/**
 * A customer's default shipping (else first saved) and billing (else
 * shipping) addresses for a new order, as admin's New order page sends
 * them (customerOrderAddresses).
 */
export function customerOrderAddresses(
  customer: CustomerDetail | null | undefined,
) {
  const saved = customer?.addresses ?? [];
  const shipping = saved.find((a) => a.isDefaultShipping) ?? saved[0];
  const billing = saved.find((a) => a.isDefaultBilling) ?? shipping;
  const email = customer ? customerEmail(customer) : null;
  return {
    shippingAddress: shipping ? toOrderAddress(shipping, email) : null,
    billingAddress: billing ? toOrderAddress(billing, email) : null,
  };
}
