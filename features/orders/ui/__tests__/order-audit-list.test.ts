import { formatType, messageWithoutActor } from "../order-audit-list";

describe("formatType", () => {
  it("reads an event type in plain words", () => {
    expect(formatType("item_added")).toBe("Item added");
    expect(formatType("reopened_for_payment")).toBe("Reopened for payment");
  });

  it("calls every kind of creation Order created", () => {
    expect(formatType("created")).toBe("Order created");
    expect(formatType("created_manual")).toBe("Order created");
  });

  it("drops order_ where the order is already the subject", () => {
    expect(formatType("order_fulfilled")).toBe("Fulfilled");
  });

  it("keeps POS in capitals", () => {
    expect(formatType("pos_deduct_forced")).toBe("POS deduct forced");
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

describe("messageWithoutActor", () => {
  it("takes the name off the end, where older backends put it", () => {
    expect(
      messageWithoutActor(
        "Recorded cash payment of 220000.00 NGN · by Amaka Okoye",
        "Amaka Okoye",
      ),
    ).toBe("Recorded cash payment of 220000.00 NGN");
    expect(messageWithoutActor("By Amaka Okoye", "Amaka Okoye")).toBeNull();
  });

  it("leaves a message alone when it doesn't end with the name", () => {
    expect(messageWithoutActor("Manual order created", "Amaka Okoye")).toBe(
      "Manual order created",
    );
    expect(messageWithoutActor("Paid by Amaka Okoye's card", null)).toBe(
      "Paid by Amaka Okoye's card",
    );
  });
});
