// The only currencies shoppers can see prices in and pay in: ones
// SalesCenta's Stripe charges. Mirrors DISPLAY_CURRENCIES in the backend
// (domains/fx) and admin, so a code saved for anything else is ignored.
export const DISPLAY_CURRENCIES = ["USD", "GBP", "EUR", "CAD"] as const;

export const CURRENCY_LABELS: Record<string, string> = {
  NGN: "Naira (NGN)",
  USD: "US Dollar (USD)",
  EUR: "Euro (EUR)",
  GBP: "British Pound (GBP)",
  CAD: "Canadian Dollar (CAD)",
  AUD: "Australian Dollar (AUD)",
  ZAR: "South African Rand (ZAR)",
  GHS: "Ghanaian Cedi (GHS)",
  KES: "Kenyan Shilling (KES)",
};

// Same list as admin's store settings (general-settings.config).
export const LOCALE_OPTIONS = [
  { label: "English (Nigeria)", value: "en-NG" },
  { label: "English (Ghana)", value: "en-GH" },
  { label: "English (South Africa)", value: "en-ZA" },
  { label: "French (Senegal)", value: "fr-SN" },
  { label: "French (Côte d’Ivoire)", value: "fr-CI" },
];

// What each currency adds to the official rate, as the backend applies it
// (DISPLAY_RATE_MARGINS), and the .99 rounding after it. Shown to the
// merchant so the converted prices aren't a surprise.
export const MARGIN_NOTE =
  "Converted at daily exchange rates, plus a margin for card and conversion costs (GBP 4%, EUR 5%, USD and CAD 5.5%), then rounded up to a price ending in .99.";

/** The currencies a store offers besides its own, as the backend reads them. */
export function offeredCurrencies(
  defaultCurrency: string | null | undefined,
  supported: readonly string[] | null | undefined,
): string[] {
  const own = (defaultCurrency ?? "NGN").toUpperCase();
  return Array.from(
    new Set((supported ?? []).map((c) => c.toUpperCase())),
  ).filter(
    (c) => c !== own && (DISPLAY_CURRENCIES as readonly string[]).includes(c),
  );
}
