import {
  countryFor,
  emptyFormValues,
  shippingFeeLabel,
  toFormValues,
  toInput,
  validate,
} from "../shipping-option-form";
import type { ShippingOption } from "../../hooks/use-shipping-options";

const money = (v: unknown) => `₦${Number(v)}`;

const weightOption: ShippingOption = {
  id: "o1",
  name: "Lagos",
  countryCode: "NG",
  states: ["Lagos"],
  price: "2000.00",
  pricingMode: "weight",
  freeShippingThreshold: "50000.00",
  weightTiers: [
    { id: "t2", minWeightGrams: 2001, maxWeightGrams: 5000, amount: "4000.00", sortOrder: 1 },
    { id: "t1", minWeightGrams: 0, maxWeightGrams: 2000, amount: "2500.00", sortOrder: 0 },
    { id: "t3", minWeightGrams: 5001, maxWeightGrams: null, amount: "7000.00", sortOrder: 2 },
  ],
  isActive: false,
  sortOrder: 0,
};

describe("shipping option form", () => {
  it("reads weight bands back in kg, lightest first, with the heavier band apart", () => {
    const v = toFormValues(weightOption);
    expect(v.pricingMode).toBe("weight");
    expect(v.bands).toEqual([
      { maxKg: "2", amount: "2500" },
      { maxKg: "5", amount: "4000" },
    ]);
    expect(v.hasHeavierBand).toBe(true);
    expect(v.heavierAmount).toBe("7000");
    expect(v.freeShippingEnabled).toBe(true);
    expect(v.isActive).toBe(false);
  });

  it("sends bands as 'up to N kg', the heavier one last with no limit", () => {
    const input = toInput(toFormValues(weightOption), "NG");
    expect(input.weightTiers).toEqual([
      { maxWeightKg: 2, amount: 2500 },
      { maxWeightKg: 5, amount: 4000 },
      { maxWeightKg: null, amount: 7000 },
    ]);
    expect(input.freeShippingThreshold).toBe(50000);
    expect(input.isActive).toBe(false);
  });

  it("leaves stored bands alone when the option is a flat fee", () => {
    const v = { ...emptyFormValues(), name: "Nationwide", price: "3000" };
    expect(toInput(v, null).weightTiers).toBeUndefined();
    expect(toInput(v, null).price).toBe(3000);
  });

  it("checks the fee and bands as admin does", () => {
    expect(validate({ ...emptyFormValues(), name: "" })).toMatch(/name/);
    expect(validate({ ...emptyFormValues(), name: "A", price: "" })).toMatch(/fee/);
    const weight = { ...emptyFormValues(), name: "A", pricingMode: "weight" as const };
    expect(validate({ ...weight, bands: [{ maxKg: "0", amount: "1" }] })).toMatch(/weight above 0/);
    expect(
      validate({
        ...weight,
        bands: [
          { maxKg: "2", amount: "1" },
          { maxKg: "2", amount: "2" },
        ],
        heavierAmount: "3",
      }),
    ).toMatch(/another band/);
    expect(
      validate({ ...weight, bands: [{ maxKg: "2", amount: "1" }], heavierAmount: "3" }),
    ).toBeNull();
  });

  it("gives the option a country only when every region is in it", () => {
    expect(countryFor(["Lagos", "FCT"], null, "NG")).toBe("NG");
    expect(countryFor(["Lagos", "Accra"], null, "NG")).toBeNull();
    expect(countryFor([], null, "NG")).toBeNull();
    expect(countryFor(["Accra"], "GH", "NG")).toBe("GH");
  });

  it("shows a weight option's fee as the range of its bands", () => {
    expect(shippingFeeLabel(weightOption, money)).toBe("₦2500 – ₦7000");
    expect(
      shippingFeeLabel({ ...weightOption, pricingMode: "flat" }, money),
    ).toBe("₦2000");
  });
});
