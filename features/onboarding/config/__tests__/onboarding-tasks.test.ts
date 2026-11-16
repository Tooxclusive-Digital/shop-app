import { nextOnboardingTask } from "../onboarding-tasks";

describe("nextOnboardingTask", () => {
  it("puts something to sell first, then getting paid", () => {
    expect(
      nextOnboardingTask({
        payment_setup: false,
        online_store_customization: false,
        shipping_setup: false,
        products_added: false,
        tax_review: false,
      }),
    ).toBe("products_added");
    expect(
      nextOnboardingTask({
        payment_setup: false,
        online_store_customization: false,
        shipping_setup: false,
        products_added: true,
        tax_review: false,
      }),
    ).toBe("payment_setup");
  });

  it("leaves tax till last", () => {
    expect(
      nextOnboardingTask({
        payment_setup: true,
        online_store_customization: true,
        shipping_setup: true,
        products_added: true,
        tax_review: false,
      }),
    ).toBe("tax_review");
  });

  it("works for a bookings business's tasks", () => {
    expect(
      nextOnboardingTask({
        payment_setup: false,
        services_added: false,
        availability_set: false,
      }),
    ).toBe("services_added");
  });

  it("is nothing once everything's done", () => {
    expect(
      nextOnboardingTask({ payment_setup: true, products_added: true }),
    ).toBeNull();
  });
});
