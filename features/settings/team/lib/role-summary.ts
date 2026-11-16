/**
 * What a default role sees in the app, in a line, for the note after a
 * business invites its first staff member (docs/simple-by-default). It
 * follows Home by role and the default permissions: sales figures need
 * analytics.read, which owners, managers, accountants and sales leads have.
 * A role a merchant made gets the general line.
 */
const SUMMARY: Record<string, string> = {
  owner: "They'll see everything, sales figures included.",
  manager:
    "They'll see everything you do except billing, sales figures included.",
  accountant: "They'll see everything, sales figures and billing included.",
  sales_lead: "They'll see orders, quotes, customers and your sales figures.",
  sales:
    "They'll see orders, quotes and customers, but not your sales figures.",
  staff: "They'll see orders and customers, but not your sales figures.",
  support: "They'll see orders and customers, but can't change them.",
  marketing:
    "They'll see promotions, customers and website visits, but not your sales figures.",
  warehouse_staff:
    "They'll see stock and what's to be sent out, but not your sales figures.",
  inventory_manager:
    "They'll see stock and orders to fulfil, but not your sales figures.",
};

export function roleSummary(roleName: string | null | undefined): string {
  return (
    (roleName && SUMMARY[roleName]) || "They'll see what their role covers."
  );
}
