import { Alert } from "react-native";

/**
 * A paid order growing: more of an item, or a new one (backend #234,
 * admin #189). The backend refuses it with ORDER_WILL_OWE and the amounts
 * unless the request says acceptOwing. Then the order goes back to
 * awaiting payment for the difference, taken with Record Payment as usual.
 * Only while it hasn't been sent for dispatch. Amounts are in kobo.
 */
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
  owedMinor?: number;
};

/**
 * The error an order edit's request failed with: an OrderWillOweError when
 * that's why. The API wraps errors as { status: "error", error: {...} }.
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

/** The query string that accepts a paid order will owe more. */
export const owingQuery = (acceptOwing?: boolean) =>
  acceptOwing ? "?acceptOwing=true" : "";

/**
 * Asks a yes/no question; resolves true for the confirm button. Alert on
 * every platform, as elsewhere: the web demo shows it in the page (#32).
 */
function confirm(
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
    `The order goes to ${money(e.totalMinor / 100)}, above the ${money(e.paidMinor / 100)} already paid, so it goes back to awaiting payment for the ${money(e.owedMinor / 100)} difference. Take it with Record Payment.`,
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
