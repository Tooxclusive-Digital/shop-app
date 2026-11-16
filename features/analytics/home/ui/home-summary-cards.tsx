import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { SummaryHero } from "@/shared/ui/summary-hero";
import type { HomeSummary } from "../hooks/use-home-summary";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

/**
 * Home's overview: gross sales as the lead figure on the brand blue, with
 * the business and website counts in the band underneath. Replaces four
 * differently tinted tiles, which gave every number the same weight.
 */
export function HomeSummaryCards({
  data,
  isLoading,
  forBookings,
  showSales = true,
}: {
  data?: HomeSummary;
  isLoading?: boolean;
  /** Reword for a business that takes bookings rather than shipping
   * goods. Only the wording changes — every figure is the same one. */
  forBookings?: boolean;
  /** False for a role that sees the website figures but not sales
   * (Marketing), as on the admin's Overview. */
  showSales?: boolean;
}) {
  const { compact } = useFormatMoney();
  const currency = data?.currency ?? undefined;
  // A dash, not 0, for nothing yet — and no change line beside it.
  const count = (n?: number) => (n ? fmtInt(n) : "—");
  const change = (n: number | undefined, pct: number | null | undefined) =>
    n ? (pct ?? null) : null;

  if (!showSales) {
    return (
      <SummaryHero
        loading={isLoading && !data}
        lead={{
          label: "Visitors",
          value: count(data?.visits),
          changePct: change(data?.visits, data?.visitsDeltaPct),
        }}
        stats={[
          {
            label: "Page views",
            value: count(data?.pageViews),
            changePct: change(data?.pageViews, data?.pageViewsDeltaPct),
          },
        ]}
      />
    );
  }

  return (
    <SummaryHero
      loading={isLoading && !data}
      lead={{
        label: forBookings ? "Revenue" : "Gross sales",
        value: data?.grossSalesMinor
          ? compact(data.grossSalesMinor / 100, currency)
          : "—",
        changePct: change(data?.grossSalesMinor, data?.grossSalesDeltaPct),
      }}
      stats={[
        // A salon completes appointments rather than fulfilling orders;
        // the figure is the same either way.
        {
          label: forBookings ? "Completed" : "Fulfilled",
          value: count(data?.fulfilledOrders),
          changePct: change(
            data?.fulfilledOrders,
            data?.fulfilledOrdersDeltaPct,
          ),
        },
        // Distinct sessions — people, not trips.
        {
          label: "Visitors",
          value: count(data?.visits),
          changePct: change(data?.visits, data?.visitsDeltaPct),
        },
        {
          label: "Page views",
          value: count(data?.pageViews),
          changePct: change(data?.pageViews, data?.pageViewsDeltaPct),
        },
      ]}
    />
  );
}
