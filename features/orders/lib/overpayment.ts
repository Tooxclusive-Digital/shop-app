/**
 * How much a payment is over what's owed, in major units, worked out in
 * kobo so 0.1 + 0.2 sums don't leave a stray fraction; 0 when it isn't
 * over. The extra can be kept as the customer's store credit.
 */
export function overpayment(amount: number, owed: number): number {
  const extraMinor = Math.round(amount * 100) - Math.round(owed * 100);
  return extraMinor > 0 ? extraMinor / 100 : 0;
}
