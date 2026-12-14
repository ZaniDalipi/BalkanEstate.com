/**
 * A random id per browser tab session, so the server can tell a returning
 * visitor's views apart from a new one's without an account.
 */
const SESSION_KEY = 'balkan_estate_session_id';

export function getOrCreateSessionId(): string {
  let sessionId = sessionStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
    sessionStorage.setItem(SESSION_KEY, sessionId);
  }
  return sessionId;
}
