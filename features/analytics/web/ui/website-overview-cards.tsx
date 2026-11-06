import type { DashboardOverview } from "../hooks/use-dashboard-overview";
import { ErrorState } from "@/shared/ui/error-state";
import { SummaryStats } from "@/shared/ui/summary-stats";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

function fmtPct01(n01: number) {
  const pct = Math.max(0, Math.min(1, n01)) * 100;
  return `${pct.toFixed(1)}%`;
}

/** True when there's any traffic to show. */
export function hasWebsiteData(data?: DashboardOverview | null): boolean {
  if (!data) return false;
  return (data.pageViews ?? 0) !== 0 || (data.visits ?? 0) !== 0;
}

/**
 * The Website tab's summary: visits (people) large on the brand blue,
 * page views, pages per visit and bounce rate in the band. Was four tiles
 * in four tints.
 */
export function WebsiteOverviewCards({
  data,
  isLoading,
  isError,
  onRetry,
}: {
  data?: DashboardOverview | null;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}) {
  if (isLoading) {
    return (
      <SummaryStats
        loading
        lead={{ label: "Visits", value: "" }}
        stats={[
          { label: "Page views", value: "" },
          { label: "Pages / visit", value: "" },
          { label: "Bounce rate", value: "" },
        ]}
      />
    );
  }

  // Without this a failed fetch renders a loading card indefinitely, which
  // is indistinguishable from a slow network.
  if (isError || !data) {
    return (
      <ErrorState
        title="Couldn't load website stats"
        description="Check your connection and try again."
        onRetry={onRetry}
      />
    );
  }

  // No traffic yet: render nothing rather than a card of zeroes.
  if (!hasWebsiteData(data)) return null;

  return (
    <SummaryStats
      lead={{
        label: "Visits",
        value: fmtInt(data.visits),
        changePct: data.deltas?.visits?.changePct ?? null,
      }}
      stats={[
        {
          label: "Page views",
          value: fmtInt(data.pageViews),
          changePct: data.deltas?.pageViews?.changePct ?? null,
        },
        {
          label: "Pages / visit",
          value: data.pagesPerVisit.toFixed(2),
          changePct: data.deltas?.pagesPerVisit?.changePct ?? null,
        },
        {
          label: "Bounce rate",
          value: fmtPct01(data.bounceRate),
          changePct: data.deltas?.bounceRate?.changePct ?? null,
          invertGood: true,
        },
      ]}
    />
  );
}
