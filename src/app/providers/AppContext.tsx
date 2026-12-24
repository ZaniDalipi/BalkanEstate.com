import React, { useEffect, useMemo } from 'react';
import type { AppAction, AppState } from '../../shared/types/models';
import { dispatchSession, useSession, useSessionValue } from '../../features/auth';
import { clearSavedLists } from '../../features/saved';
import { queryClient } from '../config/queryClient';
import { sessionFlows } from './app-state/sessionFlows';
import { listingWrites } from './app-state/listingWrites';
import { useAppRealtime } from './app-state/useAppRealtime';

export type { SignupOptions } from './app-state/sessionFlows';

type AppContextType = { state: AppState; dispatch: (action: AppAction) => void } & typeof sessionFlows & typeof listingWrites;

/**
 * The app-wide side effects of the session: live updates for the signed-in user,
 * session expiry, and forgetting the saved lists once signed out. The state
 * itself lives in its features (the session in auth, windows in the dialogs
 * store, listings, conversations, comparison, search page state).
 */
export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isAuthenticated = useSessionValue((s) => s.isAuthenticated);
  useAppRealtime();
  // Signed out (sign-out, session expiry, a failed social sign-in): forget the saved lists.
  useEffect(() => {
    if (!isAuthenticated) clearSavedLists(queryClient);
  }, [isAuthenticated]);
  return <>{children}</>;
};

/**
 * The session as the app has always read it: `state` (who is signed in), `dispatch`
 * for session events, and the sign-in and listing actions. A facade over the auth
 * feature's session store, kept so the existing readers need no change; new code
 * can use `useSession` / `useSessionValue` from the auth feature directly.
 */
export const useAppContext = (): AppContextType => {
  const state = useSession();
  return useMemo(() => ({ state, dispatch: dispatchSession, ...sessionFlows, ...listingWrites }), [state]);
};
