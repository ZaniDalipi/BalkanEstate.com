import React, { createContext, useReducer, useContext, Dispatch, useCallback, useMemo } from 'react';
import type { User, Property, Conversation, AppState, AppAction, Filters, Message, SearchPageState } from '../../shared/types/models';
import { appReducer } from './app-state/appReducer';
import { initialState } from './app-state/initialAppState';
import { useSessionActions, type SignupOptions } from './app-state/useSessionActions';
import { useListingActions } from './app-state/useListingActions';
import { useConversationActions, type ConversationTarget } from './app-state/useConversationActions';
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
  createConversation: (propertyIdOrOptions: ConversationTarget) => Promise<Conversation>;
  deleteConversation: (conversationId: string) => Promise<void>;
  sendMessage: (conversationId: string, message: Message) => Promise<void>;
  createListing: (property: Property) => Promise<Property>;
  updateListing: (property: Property) => Promise<Property>;
  updateUser: (userData: Partial<User>) => Promise<User>;
  updateSearchPageState: (newState: Partial<SearchPageState>) => void;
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
  const conversations = useConversationActions(dispatch);
  useAppRealtime(state, dispatch);

  const updateSearchPageState = useCallback((newState: Partial<SearchPageState>) => {
    dispatch({ type: 'UPDATE_SEARCH_PAGE_STATE', payload: newState });
  }, []);

  // Each group of actions is memoized, so the value changes only with the state.
  const value = useMemo<AppContextType>(
    () => ({ state, dispatch, ...session, ...listings, ...conversations, updateSearchPageState }),
    [state, session, listings, conversations, updateSearchPageState],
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
