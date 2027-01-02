/**
 * Ends every session of an account. Sessions belong to the identity module, which
 * depends on this one, so the composition root (and the test setup) hands the function in.
 */
type EndAllSessions = (userId: string, reason: string) => Promise<void>;

let end: EndAllSessions | null = null;

export const setSessionEnder = (fn: EndAllSessions): void => {
  end = fn;
};

export const endAllSessions = (userId: string, reason: string): Promise<void> => {
  if (!end) throw new Error('No session ender: call setSessionEnder at start-up');
  return end(userId, reason);
};
