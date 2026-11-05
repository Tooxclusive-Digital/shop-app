/**
 * The customer's name as invoices and quotes print it, as admin's
 * customerName (#96): their display name, else their contact's name,
 * else their email.
 */
export function customerName(c: {
  displayName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}): string {
  return (
    c.displayName?.trim() ||
    [c.firstName, c.lastName].filter(Boolean).join(" ").trim() ||
    c.email?.trim() ||
    "—"
  );
}

/** The contact person's name, when one is set. */
export const contactName = (c: {
  firstName?: string | null;
  lastName?: string | null;
}) => [c.firstName, c.lastName].filter(Boolean).join(" ").trim();

/** Same name, ignoring case and spaces: a company that only repeats the
 * display name isn't worth a second line. */
export const sameName = (a?: string | null, b?: string | null) =>
  (a ?? "").replace(/\s+/g, "").toLowerCase() ===
  (b ?? "").replace(/\s+/g, "").toLowerCase();
