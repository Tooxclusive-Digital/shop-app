import { Alert } from "react-native";

/**
 * Editing an order that has money on it (backend #232/#234, admin
 * #185/#189). The backend holds every edit to what's been paid:
 *
 * - Lower it below what's been paid (an item off or down, a discount) and
 *   it refuses with ORDER_BELOW_PAID, unless the request says
 *   keepExtraAsCredit. Then the difference goes on the customer's store
 *   credit and no money is paid back. Needs a customer on the order.
 * - Raise a paid order (more of an item, or a new one) and it refuses with
 *   ORDER_WILL_OWE, unless the request says acceptOwing. Then the order
 *   goes back to awaiting payment for the difference, taken with Record
 *   Payment as usual. Only while it hasn't been sent for dispatch.
 *
 * Prices stay as they were paid. Amounts in the errors are in kobo.
 */
export class BelowPaidError extends Error {
  constructor(
    message: string,
    readonly paidMinor: number,
    readonly totalMinor: number,
    readonly extraMinor: number,
  ) {
    super(message);
    this.name = "BelowPaidError";
  }
}

export class OrderWillOweError extends Error {
  constructor(
    message: string,
    readonly paidMinor: number,
    readonly totalMinor: number,
    readonly owedMinor: number,
  ) {
    super(message);
    this.name = "OrderWillOweError";
  }
}

type ErrorFields = {
  code?: string;
  message?: string | string[];
  paidMinor?: number;
  totalMinor?: number;
  extraMinor?: number;
  owedMinor?: number;
};

/**
 * The error an order edit's request failed with: a BelowPaidError or
 * OrderWillOweError when that's why. The API wraps errors as
 * { status: "error", error: {...} }.
 */
export function orderEditError(err: unknown): Error {
  const e = err as {
    response?: { data?: ErrorFields & { error?: ErrorFields } };
    message?: string;
  };
  const body = e?.response?.data;
  const fields = body?.error ?? body;
  const raw = fields?.message ?? e?.message;
  const message = Array.isArray(raw) ? raw[0] : raw;
  if (fields?.code === "ORDER_BELOW_PAID") {
    return new BelowPaidError(
      message ?? "That takes the order below what's been paid.",
      Number(fields.paidMinor ?? 0),
      Number(fields.totalMinor ?? 0),
      Number(fields.extraMinor ?? 0),
    );
  }
  if (fields?.code === "ORDER_WILL_OWE") {
    return new OrderWillOweError(
      message ?? "That takes the order above what's been paid.",
      Number(fields.paidMinor ?? 0),
      Number(fields.totalMinor ?? 0),
      Number(fields.owedMinor ?? 0),
    );
  }
  return new Error(message ?? "Something went wrong.");
}

/** What a paid order's edit was accepted to do: keep the difference as
 * store credit, or owe more. */
export type PaidEditFlags = {
  keepExtraAsCredit?: boolean;
  acceptOwing?: boolean;
};

/** The query string for PaidEditFlags. */
export function paidEditQuery(flags: PaidEditFlags = {}) {
  const q: string[] = [];
  if (flags.keepExtraAsCredit) q.push("keepExtraAsCredit=true");
  if (flags.acceptOwing) q.push("acceptOwing=true");
  return q.length ? `?${q.join("&")}` : "";
}

/** What an edit kept as store credit, in kobo: the backend says so on the
 * edit's response. */
export function creditedMinor(res: unknown): number {
  return Number((res as { creditedMinor?: number } | null)?.creditedMinor ?? 0);
}

/**
 * Asks a yes/no question; resolves true for the confirm button. Alert on
 * every platform, as elsewhere: the web demo shows it in the page (#32).
 */
export function confirm(
  title: string,
  message: string,
  confirmLabel: string,
): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
        { text: confirmLabel, onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/** Said when something would come off a paid order with no customer to
 * hold its value. */
export const NEEDS_CUSTOMER =
  "Add a customer to this order first: what comes off a paid order is kept as their store credit.";

/**
 * Asks before something comes off a paid order, whose value then goes on
 * the customer's store credit. `value` is what comes off, formatted.
 */
export function askToTakeOff(what: string, value: string): Promise<boolean> {
  return confirm(
    `Take ${what} off this paid order?`,
    `${value} goes on the customer's store credit to spend next time, and the order's total drops to match. No money is paid back.`,
    "Keep as store credit",
  );
}

/**
 * Asks before an edit that takes a part-paid order below what's been paid
 * keeps the difference as store credit. Without a customer there's nobody
 * to hold it, so it only says so. `money` formats a major amount in the
 * order's currency; `edit` names it ("That discount"), "That" by default.
 */
export function askToKeepDifference(
  e: BelowPaidError,
  money: (major: number) => string,
  { hasCustomer, edit = "That" }: { hasCustomer: boolean; edit?: string },
): Promise<boolean> {
  if (!hasCustomer) {
    Alert.alert(
      "Below what's been paid",
      `${edit} takes the order below the ${money(e.paidMinor / 100)} already paid. Add a customer to this order to keep the ${money(e.extraMinor / 100)} difference as their store credit.`,
    );
    return Promise.resolve(false);
  }
  return confirm(
    "Keep the difference as store credit?",
    `${edit} takes the order to ${money(e.totalMinor / 100)}, below the ${money(e.paidMinor / 100)} already paid. The ${money(e.extraMinor / 100)} difference goes on the customer's store credit to spend next time.`,
    "Keep as store credit",
  );
}

/**
 * Asks before a paid order goes back to awaiting payment for what an edit
 * adds, with the amounts the server worked out. `money` formats a major
 * amount in the order's currency.
 */
export function askToOwe(
  e: OrderWillOweError,
  what: string,
  money: (major: number) => string,
): Promise<boolean> {
  return confirm(
    `Add ${what} to this paid order?`,
    `The order goes to ${money(e.totalMinor / 100)}, above the ${money(e.paidMinor / 100)} already paid, so it goes back to awaiting payment for the ${money(e.owedMinor / 100)} difference. Take it with Record Payment: store credit, cash or any other way.`,
    "Add to order",
  );
}

/**
 * Asks before items picked for a paid order are added, from what they come
 * to (the server works out the rest once they're in).
 */
export function askToAddToPaid(addedMajor: string): Promise<boolean> {
  return confirm(
    "Add to this paid order?",
    `These add ${addedMajor}. The order goes back to awaiting payment for what hasn't been paid, to take with Record Payment.`,
    "Add to order",
  );
}

/**
 * Asks before a change to a paid order's discount or delivery fee leaves
 * it owing (admin #277): it goes back to awaiting payment for the
 * difference. `edit` names the change ("That shipping fee").
 */
export function askToLeaveOwing(
  e: OrderWillOweError,
  money: (major: number) => string,
  edit: string,
): Promise<boolean> {
  return confirm(
    `Leave the order owing ${money(e.owedMinor / 100)}?`,
    `${edit} takes the order to ${money(e.totalMinor / 100)}, above the ${money(e.paidMinor / 100)} already paid. It goes back to awaiting payment for the difference, to take with Record Payment.`,
    "Save change",
  );
}

/**
 * Makes an edit to an order that may already be paid, as admin's
 * usePaidEditAsk (#277): tries it as it is, and when the backend says it
 * goes below what's been paid or leaves the order owing, asks, then tries
 * again with the answer. Resolves true once saved, false when the person
 * said no. Other errors are thrown.
 */
export async function attemptPaidEdit(
  call: (flags: PaidEditFlags) => Promise<unknown>,
  {
    money,
    hasCustomer,
    edit,
  }: { money: (major: number) => string; hasCustomer: boolean; edit: string },
): Promise<boolean> {
  try {
    await call({});
    return true;
  } catch (e) {
    if (e instanceof BelowPaidError) {
      if (!(await askToKeepDifference(e, money, { hasCustomer, edit }))) {
        return false;
      }
      await call({ keepExtraAsCredit: true });
      return true;
    }
    if (e instanceof OrderWillOweError) {
      if (!(await askToLeaveOwing(e, money, edit))) return false;
      await call({ acceptOwing: true });
      return true;
    }
    throw e;
  }
}
