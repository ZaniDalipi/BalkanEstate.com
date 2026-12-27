import { useCallback, useEffect, useRef } from 'react';
import { useAppContext } from '@/context/AppContext';
import { forgetIntent, forgetReturnPath, rememberIntent, rememberReturnPath, takeIntent, type AuthIntent } from '@/src/shared/auth/authReturn';
import { useSecondStepStore } from '../two-step/pendingSecondStep';

interface ContinueAfterSignIn {
  kind: AuthIntent['kind'];
  /** What the action is about; only the page showing that same thing goes on with it. */
  key: string;
  isAuthed: boolean;
  /** False while the page still loads something the action depends on. */
  isReady?: boolean;
  /** Goes on with the action; `data` is what was handed to the request. */
  onContinue: (data: unknown) => void;
}

/**
 * "Sign in first" without losing what the user was doing: the returned function
 * opens the sign-in window over the page, and once they are signed in and back
 * (by email, or Google/Apple, which leave the site, see authReturn) the action
 * goes on by itself. Closing the window without signing in drops it.
 */
export function useContinueAfterSignIn({ kind, key, isAuthed, isReady = true, onContinue }: ContinueAfterSignIn) {
  const { state, dispatch } = useAppContext();
  const latest = useRef(onContinue);
  latest.current = onContinue;

  useEffect(() => {
    if (!isAuthed || !isReady) return;
    const intent = takeIntent(kind, key);
    if (intent) latest.current(intent.data);
  }, [isAuthed, isReady, kind, key]);

  // An admin's sign-in goes on in the second-step dialog after the window closed.
  const isSecondStepPending = useSecondStepStore((store) => store.pending !== null);
  const isSigningIn = state.isAuthModalOpen || isSecondStepPending;
  const wasSigningIn = useRef(isSigningIn);
  useEffect(() => {
    if (wasSigningIn.current && !isSigningIn && !isAuthed) {
      forgetIntent();
      forgetReturnPath();
    }
    wasSigningIn.current = isSigningIn;
  }, [isSigningIn, isAuthed]);

  return useCallback(
    (data?: unknown) => {
      rememberReturnPath();
      rememberIntent({ kind, key, data });
      // Left over from a sign-in the user gave up on; it would take them there instead of back here.
      dispatch({ type: 'SET_PENDING_REDIRECT', payload: null });
      dispatch({ type: 'SET_PENDING_SUBSCRIPTION', payload: null });
      dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
    },
    [kind, key, dispatch],
  );
}
