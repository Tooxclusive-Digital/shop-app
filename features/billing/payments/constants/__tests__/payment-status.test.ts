import { paymentMethodLabel } from "../payment-status";

describe("paymentMethodLabel", () => {
  it.each([
    ["bank_transfer", "Bank transfer"],
    ["cash", "Cash"],
    ["pos", "POS machine"],
    ["gateway", "Online"],
    ["manual", "Manual"],
    ["store_credit", "Store credit"],
  ])("reads %s in plain words", (method, label) => {
    expect(paymentMethodLabel(method)).toBe(label);
  });

  it("never shows a stored value it doesn't know", () => {
    expect(paymentMethodLabel("mobile_money")).toBe("Mobile money");
  });

  it("shows a dash when there is no method", () => {
    expect(paymentMethodLabel(null)).toBe("—");
  });
});
