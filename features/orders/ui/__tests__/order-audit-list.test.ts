import { formatType } from "../order-audit-list";

describe("formatType", () => {
  it("title-cases and replaces underscores with spaces", () => {
    expect(formatType("order_created")).toBe("Order Created");
  });

  it("handles a single-word type", () => {
    expect(formatType("shipped")).toBe("Shipped");
  });

  it("falls back to a generic label for null (regression: audit events with no type crashed the order detail screen)", () => {
    expect(formatType(null)).toBe("Update");
  });

  it("falls back to a generic label for undefined", () => {
    expect(formatType(undefined)).toBe("Update");
  });

  it("falls back to a generic label for an empty string", () => {
    expect(formatType("")).toBe("Update");
  });
});
