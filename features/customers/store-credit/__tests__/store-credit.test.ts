import { keptAsCreditMinor } from "../use-store-credit";
import { describeEntry } from "../describe-entry";

const ORDER = "order-1";

describe("keptAsCreditMinor", () => {
  it("counts what moved off this order onto the customer's balance", () => {
    const entries = [
      { kind: "dropped_item" as const, orderId: ORDER, amountMinor: 3500000 },
      { kind: "overpaid" as const, orderId: ORDER, amountMinor: 20000000 },
      { kind: "order_reduced" as const, orderId: ORDER, amountMinor: 100000 },
      // Spending credit on the order, or a return, isn't money moved off it.
      { kind: "spent" as const, orderId: ORDER, amountMinor: -700000 },
      { kind: "return" as const, orderId: ORDER, amountMinor: 900000 },
      // Another order's credit.
      { kind: "dropped_item" as const, orderId: "order-2", amountMinor: 5000 },
    ];
    expect(keptAsCreditMinor(entries, ORDER)).toBe(23600000);
  });

  it("is nothing without history", () => {
    expect(keptAsCreditMinor(undefined, ORDER)).toBe(0);
  });
});

describe("describeEntry", () => {
  const entry = (
    kind: Parameters<typeof describeEntry>[0]["kind"],
    more: Partial<Parameters<typeof describeEntry>[0]> = {},
  ) => ({
    kind,
    orderNumber: "SO-1042",
    paymentMethod: null,
    amountMinor: 100,
    ...more,
  });

  it("says what happened, with the order", () => {
    expect(describeEntry(entry("dropped_item"))).toBe(
      "Item dropped from order SO-1042",
    );
    expect(describeEntry(entry("order_reduced"))).toBe(
      "Order SO-1042 reduced below what was paid",
    );
    expect(describeEntry(entry("spent", { amountMinor: -100 }))).toBe(
      "Spent on order SO-1042",
    );
  });

  it("names how money received came in, and which way a hand change went", () => {
    expect(
      describeEntry(
        entry("money_received", { paymentMethod: "bank_transfer" }),
      ),
    ).toBe("Money received by bank transfer");
    expect(describeEntry(entry("manual"))).toBe("Added by hand");
    expect(describeEntry(entry("manual", { amountMinor: -100 }))).toBe(
      "Taken away by hand",
    );
  });
});
