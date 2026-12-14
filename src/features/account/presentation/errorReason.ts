import { serverMessage } from '@/src/infrastructure/api/apiErrors';

export { serverMessage };

/** What to tell the user: the server's reason, else the fallback; a failure without an answer keeps its own message. */
export const errorReason = (err: unknown, fallback: string): string => {
  if (typeof err === 'object' && err !== null && 'statusCode' in err) return serverMessage(err) ?? fallback;
  return err instanceof Error && err.message ? err.message : fallback;
};
