/**
 * Extracts the human-readable message from a backend error response.
 *
 * The backend's ResponseInterceptor wraps errors as
 * `{ status: 'error', error: { message } }` — NOT `{ message }` — so every
 * screen that reads `e.response.data.message` directly silently falls back
 * to its generic copy. Use this everywhere instead of hand-rolling the
 * chain.
 */
export function getApiErrorMessage(e: unknown): string | undefined {
  const err = e as {
    response?: { data?: { error?: { message?: string }; message?: string } };
    message?: string;
  };
  return (
    err?.response?.data?.error?.message ??
    err?.response?.data?.message ??
    err?.message
  );
}
