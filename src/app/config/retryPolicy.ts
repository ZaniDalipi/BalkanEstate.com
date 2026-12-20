/**
 * When a failed request is worth trying again.
 *
 * httpClient errors carry the HTTP status on `statusCode`; older call sites
 * throw axios-shaped errors with `response.status`. A 4xx (bad request, not
 * signed in, not found, too many requests) answers the same on a retry, and
 * retrying a 429 only spends more of the visitor's request allowance — so
 * only network failures and 5xx are retried.
 */
export function errorStatus(error: unknown): number | null {
  if (typeof error !== 'object' || error === null) return null;
  const e = error as { statusCode?: unknown; status?: unknown; response?: { status?: unknown } };
  const status = e.statusCode ?? e.response?.status ?? e.status;
  return typeof status === 'number' ? status : null;
}

export function isRetryable(error: unknown): boolean {
  const status = errorStatus(error);
  return status === null || status >= 500;
}

/** Queries: up to 3 tries for network failures and server errors. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  return isRetryable(error) && failureCount < 3;
}

/** Mutations: one retry for network failures and server errors. */
export function shouldRetryMutation(failureCount: number, error: unknown): boolean {
  return isRetryable(error) && failureCount < 1;
}
