import { create } from 'zustand';
import { hasLikelyValidSession } from '@/src/infrastructure/api/tokenService';
import { sessionReducer, signedOutSession, type SessionAction, type SessionState } from '../../domain/sessionState';

// Show the full-screen loader at once when the backend has redirected back to
// /auth/callback with an access token, so the layout does not flash for a frame.
const isOAuthCallbackInProgress = () =>
  typeof window !== 'undefined' &&
  window.location.pathname.includes('auth/callback') &&
  // The token arrives behind the '#' (older links: in the query)
  !!(new URLSearchParams(window.location.hash.slice(1)).get('token') ?? new URLSearchParams(window.location.search).get('token'));

/** Restoring a session (a session hint or an OAuth callback) shows the loader from the start. */
const startingSession = () => signedOutSession(hasLikelyValidSession() || isOAuthCallbackInProgress());

const useSessionStore = create<SessionState>()(startingSession);

/** Applies one session event (sign-in, user change, expiry …). Stable: safe in effects. */
export const dispatchSession = (action: SessionAction): void =>
  useSessionStore.setState((s) => sessionReducer(s, action), true);

/** The whole session, re-rendering on any change to it. */
export const useSession = (): SessionState => useSessionStore((s) => s);

/** One value of the session, re-rendering only when it changes. */
export const useSessionValue = <T,>(select: (s: SessionState) => T): T => useSessionStore(select);

/** The session now, outside React (flows, tests). */
export const sessionNow = (): SessionState => useSessionStore.getState();

/** Back to the starting session (tests). */
export const resetSession = (): void => useSessionStore.setState(startingSession(), true);
