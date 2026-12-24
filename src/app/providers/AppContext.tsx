import React, { createContext, useReducer, useContext, Dispatch, useMemo } from 'react';
import type { User, Property, AppState, AppAction, Filters } from '../../shared/types/models';
import { appReducer } from './app-state/appReducer';
import { initialState } from './app-state/initialAppState';
import { useSessionActions, type SignupOptions } from './app-state/useSessionActions';
import { useListingActions } from './app-state/useListingActions';
import { useAppRealtime } from './app-state/useAppRealtime';

export { appReducer, initialState };

interface AppContextType {
  state: AppState;
  dispatch: Dispatch<AppAction>;
  checkAuthStatus: () => Promise<void>;
  login: (emailOrPhone: string, pass: string) => Promise<User>;
  signup: (email: string, pass: string, options?: SignupOptions) => Promise<User>;
  logout: () => Promise<void>;
  logoutAllDevices: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  resetPassword: (token: string, newPassword: string) => Promise<User>;
  loginWithSocial: (provider: 'google' | 'apple') => void;
  handleOAuthCallback: (token: string, refreshToken?: string) => void;
  fetchProperties: (filters?: Filters) => Promise<void>;
  createListing: (property: Property) => Promise<Property>;
  updateListing: (property: Property) => Promise<Property>;
  updateUser: (userData: Partial<User>) => Promise<User>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

/**
 * The app-wide state: the reducer lives in `app-state/` (one file per part)
 * and the actions in its hooks; this provider puts them together.
 */
export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const session = useSessionActions(state, dispatch);
  const listings = useListingActions(state.currentUser, dispatch);
  useAppRealtime(state, dispatch);

  // Each group of actions is memoized, so the value changes only with the state.
  const value = useMemo<AppContextType>(
    () => ({ state, dispatch, ...session, ...listings }),
    [state, session, listings],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = (): AppContextType => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
