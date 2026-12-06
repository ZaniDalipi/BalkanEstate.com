/**
 * The status the detail and My Listings queries' retry rules look for: `error.response.status`.
 * The HTTP client sets `statusCode` instead, so this is never set and those rules always
 * retry (pinned by the characterization tests; an open item, not changed here).
 */
export const replyStatus = (error: unknown): number | undefined =>
  (error as { response?: { status?: number } } | null)?.response?.status;
