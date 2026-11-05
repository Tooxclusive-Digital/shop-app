import { EmptyState } from "./empty-state";
import { accessErrorCopy } from "../api/access-error";

type ErrorStateProps = {
  title?: string;
  description?: string;
  onRetry?: () => void;
  /** The failed request's error. A 403 (no access, or not on the plan)
   * then says so instead of blaming the connection, and offers no retry:
   * trying again won't change the answer. */
  error?: unknown;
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
  error,
}: ErrorStateProps) {
  const access = error ? accessErrorCopy(error) : null;
  if (access) {
    return (
      <EmptyState
        icon="lock"
        title={access.title}
        description={access.description}
      />
    );
  }
  return (
    <EmptyState
      icon="alert-triangle"
      title={title}
      description={description}
      primaryAction={onRetry ? { label: "Try again", onPress: onRetry } : undefined}
    />
  );
}
