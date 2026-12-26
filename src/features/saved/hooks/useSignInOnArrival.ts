import { useEffect, useRef } from 'react';
import { useAppContext } from '@/context/AppContext';

/**
 * Opens the sign-in window for a visitor who lands on a page of their own
 * signed out, as from an alert email. The window remembers this page and comes
 * back to it. Only on arrival: signing out here does not ask to sign in again,
 * and an expired session already has its own window.
 */
export function useSignInOnArrival(): void {
  const { state, dispatch } = useAppContext();
  const shouldAsk = useRef(!state.isAuthenticated && !state.isSessionExpiredModalOpen);
  useEffect(() => {
    if (!shouldAsk.current) return;
    shouldAsk.current = false;
    dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
  }, [dispatch]);
}
