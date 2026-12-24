import type { AppState } from '../../../shared/types/models';
import { MUNICIPALITY_DATA } from '../../../shared/geo/municipalities';
import { hasLikelyValidSession } from '../../../infrastructure/api/tokenService';

// Show the FullScreenLoader immediately when the backend has redirected back to
// /auth/callback with an access token. Without this, the main layout flashes for
// one frame before handleOAuthCallback can dispatch AUTH_CHECK_START.
const isOAuthCallbackInProgress =
  typeof window !== 'undefined' &&
  window.location.pathname.includes('auth/callback') &&
  !!new URLSearchParams(window.location.search).get('token');

export const initialState: AppState = {
  user: null,
  onboardingComplete: true,
  // Show the loader when:
  // 1. A likely-valid session exists (session cookie present) → restoring silently
  // 2. An OAuth callback is in progress → token must be verified before rendering
  isAuthenticating: hasLikelyValidSession() || isOAuthCallbackInProgress,
  pendingEmailVerification: null,
  isAuthenticated: false,
  isLoadingUserData: false,
  currentUser: null,
  allMunicipalities: MUNICIPALITY_DATA,
  pendingRedirect: null,
  isSessionExpiredModalOpen: false,
};
