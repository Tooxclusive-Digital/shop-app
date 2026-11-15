import {
  OrderWillOweError,
  orderEditError,
  owingQuery,
} from "../order-will-owe";

/** An axios error as the API sends it: { status: "error", error: {...} }. */
const apiError = (error: Record<string, unknown>) => ({
  message: "Request failed with status code 400",
  response: { data: { status: "error", error } },
});

describe("orderEditError", () => {
  it("reads ORDER_WILL_OWE with the amounts", () => {
    const e = orderEditError(
      apiError({
        code: "ORDER_WILL_OWE",
        message: "That takes the order to ₦12,000 …",
        paidMinor: 1000000,
        totalMinor: 1200000,
        owedMinor: 200000,
      }),
    );
    expect(e).toBeInstanceOf(OrderWillOweError);
    expect(e.message).toBe("That takes the order to ₦12,000 …");
    expect(e as OrderWillOweError).toMatchObject({
      paidMinor: 1000000,
      totalMinor: 1200000,
      owedMinor: 200000,
    });
  });

  it("gives any other refusal as a plain error with its message", () => {
    const e = orderEditError(
      apiError({ message: "This order has been sent for dispatch." }),
    );
    expect(e).not.toBeInstanceOf(OrderWillOweError);
    expect(e.message).toBe("This order has been sent for dispatch.");
  });

  it("takes the first of several validation messages", () => {
    const e = orderEditError(apiError({ message: ["quantity must be ≥ 1"] }));
    expect(e.message).toBe("quantity must be ≥ 1");
  });

  it("falls back to the network error's message", () => {
    expect(orderEditError(new Error("Network Error")).message).toBe(
      "Network Error",
    );
  });
});

describe("owingQuery", () => {
  it("adds acceptOwing only when accepted", () => {
    expect(owingQuery(true)).toBe("?acceptOwing=true");
    expect(owingQuery(false)).toBe("");
    expect(owingQuery()).toBe("");
  });
});
