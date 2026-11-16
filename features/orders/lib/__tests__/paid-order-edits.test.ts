import { Alert } from "react-native";
import {
  BelowPaidError,
  OrderWillOweError,
  askToKeepDifference,
  creditedMinor,
  orderEditError,
  paidEditQuery,
} from "../paid-order-edits";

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

  it("reads ORDER_BELOW_PAID with the amounts", () => {
    const e = orderEditError(
      apiError({
        code: "ORDER_BELOW_PAID",
        message: "That takes the order below what's been paid.",
        paidMinor: 1000000,
        totalMinor: 800000,
        extraMinor: 200000,
      }),
    );
    expect(e).toBeInstanceOf(BelowPaidError);
    expect(e as BelowPaidError).toMatchObject({
      paidMinor: 1000000,
      totalMinor: 800000,
      extraMinor: 200000,
    });
  });

  it("gives any other refusal as a plain error with its message", () => {
    const e = orderEditError(
      apiError({ message: "This order has been sent for dispatch." }),
    );
    expect(e).not.toBeInstanceOf(OrderWillOweError);
    expect(e).not.toBeInstanceOf(BelowPaidError);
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

describe("paidEditQuery", () => {
  it("adds only what was accepted", () => {
    expect(paidEditQuery({ acceptOwing: true })).toBe("?acceptOwing=true");
    expect(paidEditQuery({ keepExtraAsCredit: true })).toBe(
      "?keepExtraAsCredit=true",
    );
    expect(paidEditQuery({ acceptOwing: false })).toBe("");
    expect(paidEditQuery()).toBe("");
  });
});

describe("creditedMinor", () => {
  it("reads what an edit kept as credit, else nothing", () => {
    expect(creditedMinor({ ok: true, creditedMinor: 450000 })).toBe(450000);
    expect(creditedMinor({ ok: true })).toBe(0);
    expect(creditedMinor(undefined)).toBe(0);
  });
});

describe("askToKeepDifference", () => {
  const money = (n: number) => `₦${n.toLocaleString("en-NG")}`;
  const below = new BelowPaidError("below", 1000000, 800000, 200000);

  afterEach(() => jest.restoreAllMocks());

  it("asks, with the amounts, when there's a customer to hold it", async () => {
    const alert = jest
      .spyOn(Alert, "alert")
      .mockImplementation((_t, _m, buttons) => buttons?.[1]?.onPress?.());
    await expect(
      askToKeepDifference(below, money, { hasCustomer: true }),
    ).resolves.toBe(true);
    expect(alert.mock.calls[0][1]).toBe(
      "That takes the order to ₦8,000, below the ₦10,000 already paid. The ₦2,000 difference goes on the customer's store credit to spend next time.",
    );
  });

  it("only explains without a customer, and goes no further", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    await expect(
      askToKeepDifference(below, money, {
        hasCustomer: false,
        edit: "That discount",
      }),
    ).resolves.toBe(false);
    expect(alert.mock.calls[0][1]).toContain(
      "That discount takes the order below the ₦10,000 already paid. Add a customer",
    );
    expect(alert.mock.calls[0][2]).toBeUndefined();
  });
});
