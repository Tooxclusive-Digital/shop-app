// Markets offered wherever the app asks "where do you want to sell?" (setup
// wizard's primary-market picker) — each mapped to the currency that market
// should default to. Mirrors the admin dashboard's own MARKET_COUNTRIES list
// (admin/src/shared/config/market-countries.config.ts) so both surfaces stay
// consistent — kept as a separate copy since this is a different app/repo.
export const MARKET_COUNTRIES = [
  { label: "Nigeria", value: "Nigeria", currency: "NGN" },
  { label: "United States", value: "United States", currency: "USD" },
  { label: "United Kingdom", value: "United Kingdom", currency: "GBP" },
  { label: "Canada", value: "Canada", currency: "CAD" },
  { label: "Australia", value: "Australia", currency: "AUD" },
  { label: "South Africa", value: "South Africa", currency: "ZAR" },
  { label: "Ghana", value: "Ghana", currency: "GHS" },
  { label: "Kenya", value: "Kenya", currency: "KES" },
  { label: "Ireland", value: "Ireland", currency: "EUR" },
] as const;

export type MarketCountry = (typeof MARKET_COUNTRIES)[number]["value"];

export function currencyForCountry(country: string): string {
  return MARKET_COUNTRIES.find((c) => c.value === country)?.currency ?? "USD";
}
