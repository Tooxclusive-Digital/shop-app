import { overpayment } from "../overpayment";

describe("overpayment", () => {
  it("is what's paid beyond what's owed", () => {
    expect(overpayment(2876000, 2676000)).toBe(200000);
    expect(overpayment(100.3, 100.1)).toBe(0.2);
  });

  it("is nothing at or under what's owed", () => {
    expect(overpayment(2676000, 2676000)).toBe(0);
    expect(overpayment(500, 2676000)).toBe(0);
    expect(overpayment(0.1 + 0.2, 0.3)).toBe(0);
  });
});
