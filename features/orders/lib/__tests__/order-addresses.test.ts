import {
  customerName,
  isCustomerStandIn,
  orderAddresses,
} from "../order-addresses";
import type { OrderCustomer, OrderWithItems } from "../../types/order.type";

const kemi: OrderCustomer = {
  id: "c1",
  displayName: "Kemi Adebayo",
  firstName: "Kemi",
  lastName: "Adebayo",
  email: "kemi@example.test",
  phone: "+2348037770142",
  defaultShippingAddress: null,
  defaultBillingAddress: null,
};

const order = (o: Partial<OrderWithItems>): OrderWithItems =>
  ({
    id: "o1",
    orderNumber: "ORD-000010",
    storeId: "s1",
    status: "paid",
    channel: "pos",
    currency: "NGN",
    sourceType: "pos",
    items: [],
    shippingAddress: null,
    billingAddress: null,
    customer: null,
    ...o,
  }) as OrderWithItems;

// What the backend sends 1.1.1 builds for an order with no address.
const standIn = {
  firstName: "Kemi",
  lastName: "Adebayo",
  phone: "+2348037770142",
  address1: "+2348037770142",
  city: "kemi@example.test",
};

describe("orderAddresses", () => {
  it("treats the backend's customer stand-in as no address", () => {
    expect(isCustomerStandIn(standIn, kemi)).toBe(true);
    expect(
      orderAddresses(order({ shippingAddress: standIn, customer: kemi })),
    ).toEqual({ shipping: null, billing: null, fromCustomer: false });
  });

  it("uses the stand-in rule for an email-only customer too", () => {
    const noPhone = { ...kemi, phone: null };
    expect(
      isCustomerStandIn(
        { firstName: "Kemi", address1: "kemi@example.test", city: null },
        noPhone,
      ),
    ).toBe(true);
  });

  it("keeps the order's own address, with billing falling back to it", () => {
    const real = {
      firstName: "Kemi",
      address1: "12 Admiralty Way",
      city: "Lekki",
      state: "Lagos",
      country: "Nigeria",
    };
    expect(isCustomerStandIn(real, kemi)).toBe(false);
    expect(
      orderAddresses(order({ shippingAddress: real, customer: kemi })),
    ).toEqual({ shipping: real, billing: real, fromCustomer: false });
  });

  it("falls back to the customer's saved address", () => {
    const saved = {
      firstName: "Kemi",
      address1: "4 Bourdillon Road",
      city: "Ikoyi",
      country: "Nigeria",
    };
    const res = orderAddresses(
      order({
        shippingAddress: standIn,
        customer: { ...kemi, defaultShippingAddress: saved },
      }),
    );
    expect(res).toEqual({
      shipping: saved,
      billing: saved,
      fromCustomer: true,
    });
  });

  it("has nothing for a walk-in sale with no customer", () => {
    expect(orderAddresses(order({}))).toEqual({
      shipping: null,
      billing: null,
      fromCustomer: false,
    });
  });
});

describe("customerName", () => {
  it("prefers the display name, then first and last, then company", () => {
    expect(customerName(kemi)).toBe("Kemi Adebayo");
    expect(customerName({ id: "c2", firstName: "Ada", lastName: "Obi" })).toBe(
      "Ada Obi",
    );
    expect(customerName({ id: "c3", companyName: "Cedar Court Hotel" })).toBe(
      "Cedar Court Hotel",
    );
    expect(customerName({ id: "c4" })).toBeNull();
  });
});
