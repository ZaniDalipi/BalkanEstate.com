import { useCallback, useEffect } from 'react';
import { useAppContext } from '@/src/app/providers/AppContext';

/** Signed out (once the session check is done): open the sign-in dialog, coming back here after. */
export function useSignInPrompt() {
  const { state, dispatch } = useAppContext();
  const prompt = useCallback(() => {
    dispatch({ type: 'SET_PENDING_REDIRECT', payload: 'account' });
    dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
  }, [dispatch]);

  useEffect(() => {
    if (!state.isAuthenticating && !state.currentUser) prompt();
  }, [state.isAuthenticating, state.currentUser, prompt]);

  return prompt;
}
