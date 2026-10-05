import { formatChange } from "../summary-hero";

describe("formatChange", () => {
  it("shows one decimal under 100%", () => {
    expect(formatChange(0.996)).toBe("+99.6%");
    expect(formatChange(0.05)).toBe("+5.0%");
    expect(formatChange(-0.667)).toBe("-66.7%");
  });

  it("drops the decimal from 100% up", () => {
    expect(formatChange(2.8)).toBe("+280%");
    expect(formatChange(-1)).toBe("-100%");
  });

  it("caps very large changes", () => {
    expect(formatChange(12.5)).toBe("+999%+");
  });

  it("shows no change without a sign", () => {
    expect(formatChange(0)).toBe("0.0%");
  });
});
