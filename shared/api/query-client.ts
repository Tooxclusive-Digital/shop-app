import { QueryClient } from "@tanstack/react-query";

// Cached data stays useful for a day — screens render instantly from the
// last sync while fresh data loads behind them, instead of spinners on
// every open or flaky connection.
//
// Its own module so code outside React (the axios interceptor) can reach
// the same client: a lockout answer from the API refreshes the
// subscription, which is what SubscriptionGate reads.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 24 * 60 * 60 * 1000,
      // Without this, every remount refetches even data that rarely
      // changes; 30s avoids redundant round-trips on quick tab flips while
      // still keeping a live storefront's data fresh.
      staleTime: 30 * 1000,
      // Default (3 retries, exponential backoff) means a dead connection
      // takes ~4x the axios timeout before an error can render. One retry
      // still tolerates a single flaky request without that multi-attempt
      // hang.
      retry: 1,
    },
  },
});
