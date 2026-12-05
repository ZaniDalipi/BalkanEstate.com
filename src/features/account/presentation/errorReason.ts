/** The message the server sent with a refusal, or null (no answer, or none given). */
export const serverMessage = (err: unknown): string | null => {
  if (typeof err !== 'object' || err === null || !('statusCode' in err)) return null;
  const details = (err as { details?: { message?: unknown } }).details;
  return typeof details?.message === 'string' && details.message ? details.message : null;
};

/** What to tell the user: the server's reason, else the fallback; a failure without an answer keeps its own message. */
export const errorReason = (err: unknown, fallback: string): string => {
  if (typeof err === 'object' && err !== null && 'statusCode' in err) return serverMessage(err) ?? fallback;
  return err instanceof Error && err.message ? err.message : fallback;
};
