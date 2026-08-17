import {
  formatMoney,
  formatMoneyFromMinor,
  fmtCompactMajor,
} from "../format-money";

describe("formatMoney", () => {
  it("formats a NGN value with the naira symbol", () => {
    expect(formatMoney(1000)).toBe("₦1,000.00");
  });

  it("formats using the currency passed in", () => {
    expect(formatMoney(1000, "USD")).toBe("$1,000.00");
  });

  it("returns an em dash for null/undefined", () => {
    expect(formatMoney(null)).toBe("—");
    expect(formatMoney(undefined)).toBe("—");
  });

  it("returns an em dash for non-numeric input", () => {
    expect(formatMoney("not a number")).toBe("—");
  });

  it("formats a numeric string", () => {
    expect(formatMoney("2500.5")).toBe("₦2,500.50");
  });

  it("formats zero", () => {
    expect(formatMoney(0)).toBe("₦0.00");
  });

  it("formats negative values", () => {
    expect(formatMoney(-500)).toBe("-₦500.00");
  });
});

describe("formatMoneyFromMinor", () => {
  it("divides by 100 before formatting", () => {
    expect(formatMoneyFromMinor(150000)).toBe("₦1,500.00");
  });

  it("returns an em dash for null/undefined", () => {
    expect(formatMoneyFromMinor(null)).toBe("—");
  });

  it("returns an em dash for non-numeric input", () => {
    expect(formatMoneyFromMinor("nope")).toBe("—");
  });

  it("handles zero minor units", () => {
    expect(formatMoneyFromMinor(0)).toBe("₦0.00");
  });
});

describe("fmtCompactMajor", () => {
  it("returns full formatted value under 1,000", () => {
    expect(fmtCompactMajor(500)).toBe("₦500.00");
  });

  it("compacts thousands with one decimal and K suffix", () => {
    expect(fmtCompactMajor(1500)).toBe("₦1.5K");
  });

  it("compacts millions with two decimals and M suffix", () => {
    expect(fmtCompactMajor(2_500_000)).toBe("₦2.50M");
  });

  it("compacts billions with two decimals and B suffix", () => {
    expect(fmtCompactMajor(3_200_000_000)).toBe("₦3.20B");
  });

  it("uses the absolute value to decide the threshold for negatives", () => {
    expect(fmtCompactMajor(-1500)).toBe("₦-1.5K");
  });

  it("falls back to the raw currency code for an invalid/unrecognized currency", () => {
    // Intl.NumberFormat throws a RangeError for a currency code it doesn't
    // recognize — getCurrencySymbol's catch branch should surface the raw
    // code rather than let the error propagate.
    expect(fmtCompactMajor(1500, "NOTACODE")).toBe("NOTACODE1.5K");
  });

  it("returns an em dash for null/undefined", () => {
    expect(fmtCompactMajor(null)).toBe("—");
  });

  it("returns an em dash for non-numeric input", () => {
    expect(fmtCompactMajor("abc")).toBe("—");
  });
});
