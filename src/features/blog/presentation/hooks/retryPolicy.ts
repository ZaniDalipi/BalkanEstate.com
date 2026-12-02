/**
 * Client errors (4xx) won't succeed on a retry; network and server errors might.
 * Reads the `statusCode` the shared httpClient puts on its errors.
 */
export const isClientError = (err: unknown): boolean => {
  const status = (err as { statusCode?: number } | null)?.statusCode;
  return typeof status === 'number' && status >= 400 && status < 500;
};

/** A TanStack Query `retry` that skips 4xx and retries other failures up to `max` times. */
export const retryUnlessClientError = (max: number) => (failureCount: number, err: unknown): boolean =>
  !isClientError(err) && failureCount < max;
