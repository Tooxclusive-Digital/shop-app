export function formatMoneyNGN(value: unknown, currency = "NGN"): string {
  if (value == null) return "—";
  const n = Number(value);
  if (Number.isNaN(n)) return "—";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function fmtCompactMajor(value: unknown, currency = "NGN"): string {
  if (value == null) return "—";
  const n = Number(value);
  if (Number.isNaN(n)) return "—";
  const abs = Math.abs(n);
  const symbol = currency === "NGN" ? "₦" : currency;
  if (abs >= 1_000_000_000)
    return `${symbol}${(n / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${symbol}${(n / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${symbol}${(n / 1_000).toFixed(1)}K`;
  return formatMoneyNGN(n, currency);
}
