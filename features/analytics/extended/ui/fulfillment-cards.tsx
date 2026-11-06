import type { FulfillmentStats } from "../types/extended-analytics.type";
import { SummaryStats } from "@/shared/ui/summary-stats";

/** Hours as "5.0h" under a day, "1.4d" from a day up. */
function fmtDuration(hours: number) {
  return hours < 24 ? `${hours.toFixed(1)}h` : `${(hours / 24).toFixed(1)}d`;
}

/**
 * The Fulfilment tab's summary: average time to fulfil large on the brand
 * blue (with what it was), on-time rate and orders fulfilled in the band.
 * Was three tiles in three tints.
 */
export function FulfillmentCards({
  data,
  isLoading,
}: {
  data?: FulfillmentStats;
  isLoading: boolean;
}) {
  const loading = isLoading || !data;

  return (
    <SummaryStats
      loading={loading}
      lead={{
        label: "Average time to fulfil",
        value: data ? fmtDuration(data.avgFulfillmentHours.current) : "",
        changePct: data?.avgFulfillmentHours.changePct ?? null,
        // Faster is better.
        invertGood: true,
        note: data
          ? `Was ${fmtDuration(data.avgFulfillmentHours.previous)}`
          : undefined,
      }}
      stats={[
        {
          label: "On time",
          value: data ? `${(data.onTimeRate.current * 100).toFixed(1)}%` : "",
          note: "Within 48 hours",
          changePct: data?.onTimeRate.changePct ?? null,
        },
        {
          label: "Fulfilled",
          value: data
            ? new Intl.NumberFormat().format(data.totalFulfilled.current)
            : "",
          changePct: data?.totalFulfilled.changePct ?? null,
        },
      ]}
    />
  );
}
