import type { AppAction, AppState } from '@/src/shared/types/models';

/** The signed-in session and the events that change it (moved from the app-wide reducer). */
export type SessionState = AppState;
export type SessionAction = AppAction;

/** Nobody signed in; `isAuthenticating` shows the loader while a session is being restored. */
export const signedOutSession = (isAuthenticating: boolean): SessionState => ({
  onboardingComplete: true,
  isAuthenticating,
  pendingEmailVerification: null,
  isAuthenticated: false,
  isLoadingUserData: false,
  currentUser: null,
  pendingRedirect: null,
  isSessionExpiredModalOpen: false,
});

/** Who is signed in, the auth check, the user's data load and session expiry. */
export const sessionReducer = (state: SessionState, action: SessionAction): SessionState => {
  switch (action.type) {
    case 'AUTH_CHECK_START':
      return { ...state, isAuthenticating: true };
    case 'AUTH_CHECK_COMPLETE':
      if (!action.payload.isAuthenticated) {
        return { ...state, isAuthenticating: false, isAuthenticated: false, currentUser: null, onboardingComplete: state.onboardingComplete };
      }
      return { ...state, isAuthenticating: false, isAuthenticated: action.payload.isAuthenticated, currentUser: action.payload.user, onboardingComplete: state.onboardingComplete || action.payload.isAuthenticated };
    case 'COMPLETE_ONBOARDING':
      return { ...state, onboardingComplete: true };
    case 'SET_AUTH_STATE':
      if (!action.payload.isAuthenticated) { // signing out (the messaging feature drops the conversations)
        return { ...state, isAuthenticated: false, currentUser: null };
      }
      return { ...state, isAuthenticated: true, currentUser: action.payload.user, onboardingComplete: true, isLoadingUserData: true };
    case 'USER_DATA_LOADING':
      return { ...state, isLoadingUserData: true };
    case 'USER_DATA_SUCCESS':
      return { ...state, isLoadingUserData: false };
    case 'UPDATE_USER':
      return { ...state, currentUser: state.currentUser ? { ...state.currentUser, ...action.payload } : null };
    case 'SET_CURRENT_USER':
      return { ...state, currentUser: action.payload, isAuthenticated: true };
    case 'SESSION_EXPIRED':
      return { ...state, isSessionExpiredModalOpen: true, isAuthenticated: false, currentUser: null };
    case 'HIDE_SESSION_EXPIRED_MODAL':
      return { ...state, isSessionExpiredModalOpen: false };
    case 'SET_PENDING_REDIRECT':
      return { ...state, pendingRedirect: action.payload };
    case 'SET_PENDING_EMAIL_VERIFICATION':
      return { ...state, pendingEmailVerification: action.payload };
    default:
      return state;
  }
};
