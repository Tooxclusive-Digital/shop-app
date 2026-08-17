// Intl.NumberFormat with the wrong/no locale silently prints the raw ISO
// code instead of a symbol for currencies the locale doesn't recognize —
// e.g. undefined locale renders NGN as "NGN 90.00" instead of "₦90.00" —
// while globally-common codes like GBP/USD happen to render fine either
// way. Pin a home locale per currency so the symbol always resolves
// correctly regardless of currency mix.
const CURRENCY_LOCALES: Record<string, string> = {
  NGN: "en-NG",
  GHS: "en-GH",
  KES: "en-KE",
  ZAR: "en-ZA",
  GBP: "en-GB",
  USD: "en-US",
  EUR: "en-IE",
  CAD: "en-CA",
  AUD: "en-AU",
};

function localeFor(currency: string): string | undefined {
  return CURRENCY_LOCALES[currency];
}

function getCurrencySymbol(currency: string): string {
  try {
    const symbol = new Intl.NumberFormat(localeFor(currency), {
      style: "currency",
      currency,
    })
      .formatToParts(0)
      .find((p) => p.type === "currency")?.value;

    if (!symbol || symbol === currency) return currency;
    return symbol;
  } catch {
    return currency;
  }
}

export function formatMoney(value: unknown, currency = "NGN"): string {
  if (value == null) return "—";
  const n = Number(value);
  if (Number.isNaN(n)) return "—";
  return new Intl.NumberFormat(localeFor(currency), {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatMoneyFromMinor(
  minor: unknown,
  currency = "NGN",
): string {
  if (minor == null) return "—";
  const n = Number(minor);
  if (Number.isNaN(n)) return "—";
  return formatMoney(n / 100, currency);
}

export function fmtCompactMajor(value: unknown, currency = "NGN"): string {
  if (value == null) return "—";
  const n = Number(value);
  if (Number.isNaN(n)) return "—";
  const abs = Math.abs(n);
  const symbol = getCurrencySymbol(currency);
  if (abs >= 1_000_000_000)
    return `${symbol}${(n / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${symbol}${(n / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${symbol}${(n / 1_000).toFixed(1)}K`;
  return formatMoney(n, currency);
}
