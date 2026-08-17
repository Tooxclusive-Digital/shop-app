import { minorToMajor } from "../invoice.utils";

describe("minorToMajor", () => {
  it("divides by 100 and rounds to 2 decimal places", () => {
    expect(minorToMajor(150000)).toBe(1500);
  });

  it("keeps cents precision", () => {
    expect(minorToMajor(150050)).toBe(1500.5);
  });

  it("rounds values that don't divide evenly", () => {
    expect(minorToMajor(1)).toBe(0.01);
  });

  it("treats null/undefined as 0", () => {
    // @ts-expect-error deliberately passing null to test the ?? fallback
    expect(minorToMajor(null)).toBe(0);
    // @ts-expect-error deliberately passing undefined to test the ?? fallback
    expect(minorToMajor(undefined)).toBe(0);
  });

  it("handles zero", () => {
    expect(minorToMajor(0)).toBe(0);
  });

  it("handles negative values", () => {
    expect(minorToMajor(-500)).toBe(-5);
  });
});
