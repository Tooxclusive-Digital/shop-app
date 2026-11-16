import { roleSummary } from "../role-summary";

describe("roleSummary", () => {
  it("says what each default role sees", () => {
    expect(roleSummary("sales")).toBe(
      "They'll see orders, quotes and customers, but not your sales figures.",
    );
    expect(roleSummary("sales_lead")).toContain("your sales figures");
    expect(roleSummary("sales_lead")).not.toContain("not your sales figures");
  });

  it("falls back for a role a merchant made, or none", () => {
    expect(roleSummary("night_shift")).toBe(
      "They'll see what their role covers.",
    );
    expect(roleSummary(null)).toBe("They'll see what their role covers.");
  });
});
