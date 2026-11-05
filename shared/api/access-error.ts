/**
 * The API's "no" answers (402 and 403), told apart by the code the
 * backend puts on them (see its error-interceptor):
 * - lockout: the company's subscription isn't usable
 *   (SUBSCRIPTION_SUSPENDED from SubscriptionGuard, SUBSCRIPTION_INACTIVE
 *   from PlanGuard, or a plain 402)
 * - plan: the plan doesn't include it (PLAN_LIMIT, QUOTA_LIMIT)
 * - access: this person can't (a permission or, later, a location)
 */
export type AccessErrorKind = "lockout" | "plan" | "access";

type ErrorBody = {
  error?: { message?: string; code?: string };
  message?: string;
};

const LOCKOUT_CODES = new Set(["SUBSCRIPTION_SUSPENDED", "SUBSCRIPTION_INACTIVE"]);
const PLAN_CODES = new Set(["PLAN_LIMIT", "QUOTA_LIMIT"]);

export function accessErrorKind(e: unknown): AccessErrorKind | null {
  const res = (e as { response?: { status?: number; data?: ErrorBody } })
    ?.response;
  const status = res?.status;
  if (status !== 402 && status !== 403) return null;
  const code = res?.data?.error?.code;
  if (status === 402 || (code && LOCKOUT_CODES.has(code))) return "lockout";
  if (code && PLAN_CODES.has(code)) return "plan";
  return "access";
}

/** The backend's own wording for a 402/403, else a plain sentence. */
export function accessErrorMessage(e: unknown): string | null {
  const kind = accessErrorKind(e);
  if (!kind) return null;
  const data = (e as { response?: { data?: ErrorBody } })?.response?.data;
  const message = data?.error?.message ?? data?.message;
  if (message) return message;
  return kind === "lockout"
    ? "Your subscription needs renewing."
    : kind === "plan"
      ? "Your plan doesn't include this."
      : "You don't have access to this.";
}

/** Heading and line for a screen that couldn't load because of it. */
export function accessErrorCopy(
  e: unknown,
): { title: string; description: string } | null {
  const kind = accessErrorKind(e);
  if (!kind) return null;
  const description = accessErrorMessage(e) ?? "";
  if (kind === "lockout") {
    return { title: "Your subscription has lapsed", description };
  }
  if (kind === "plan") {
    return { title: "Not included in your plan", description };
  }
  return {
    title: "You don't have access to this",
    description: `${description} Ask the account owner if you need it.`,
  };
}
