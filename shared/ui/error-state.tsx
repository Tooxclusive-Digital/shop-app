import { EmptyState } from "./empty-state";

type ErrorStateProps = {
  title?: string;
  description?: string;
  onRetry?: () => void;
};

/**
 * Shared "fetch failed" state — visually distinct from EmptyState so a
 * failed request never reads as "nothing here" (e.g. OrdersScreen showing
 * "No orders found" when the API call actually failed, on the exact
 * screen merchants use to confirm a sale landed).
 */
export function ErrorState({
  title = "Couldn't load this",
  description = "Check your connection and try again.",
  onRetry,
}: ErrorStateProps) {
  return (
    <EmptyState
      icon="alert-triangle"
      title={title}
      description={description}
      primaryAction={onRetry ? { label: "Try again", onPress: onRetry } : undefined}
    />
  );
}
