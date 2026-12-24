import type { User } from '../../../shared/types/models';
import {
  checkAuth as apiCheckAuth,
  login as apiLogin,
  signup as apiSignup,
  logout as apiLogout,
  logoutAllDevices as apiLogoutAllDevices,
  requestPasswordReset as apiRequestPasswordReset,
  resetPassword as apiResetPassword,
  loginWithSocial as apiLoginWithSocial,
  updateUser as apiUpdateUser,
  dispatchSession as dispatch,
  sessionNow,
} from '../../../features/auth';
import { socketService } from '../../../infrastructure/realtime/socketService';
import { notificationService } from '../../../features/notifications';
import { tokenService, hasLikelyValidSession } from '../../../infrastructure/api/tokenService';
import { seedSavedLists, clearSavedLists } from '../../../features/saved';
import { conversationActions } from '../../../features/messaging';
import { dialogsNow } from '../../store/dialogsStore';
import { queryClient } from '../../config/queryClient';
import { navigate } from '../../router/navigation';
import { paths, pathForView } from '../../router/paths';
import { returnAfterSignIn } from '../../router/returnAfterSignIn';
import { loadUserData, type UserData } from './userData';

export type SignupOptions = {
  name?: string;
  phone?: string;
  role?: 'buyer' | 'private_seller' | 'agent';
  licenseNumber?: string;
  agencyInvitationCode?: string;
};

const JUST_AUTHED = 'balkanestate_just_authed';

/** Live updates (and, on a fresh sign-in, browser notifications) then token refresh. */
const startSession = (userId: string, opts: { token?: string | null; notify?: boolean } = {}) => {
  const token = opts.token === undefined ? tokenService.getAccessToken() : opts.token;
  if (token) socketService.connect(token, userId);
  if (opts.notify) notificationService.initialize();
  tokenService.initializeProactiveRefresh();
};

// The user's data lives in its features: the saved homes and searches in the
// query cache (saved), the conversations in the messaging store.
const applyUserData = (userData: UserData) => {
  seedSavedLists(queryClient, userData);
  conversationActions.setAll(userData.conversations);
  dispatch({ type: 'USER_DATA_SUCCESS' });
};

/** A new or failed session: no saved lists and no conversations. */
const applyNoUserData = () => {
  clearSavedLists(queryClient);
  conversationActions.clear();
  dispatch({ type: 'USER_DATA_SUCCESS' });
};

const loadData = async () => {
  dispatch({ type: 'USER_DATA_LOADING' });
  applyUserData(await loadUserData());
};

/** After sign-in or sign-up: verify the email, or go where the user was headed. */
const continueAfterAuth = (user: User) => {
  startSession(user.id, { notify: true });
  if (!user.isEmailVerified) {
    dispatch({ type: 'SET_PENDING_EMAIL_VERIFICATION', payload: user.email });
    return;
  }
  const { pendingRedirect } = sessionNow();
  if (pendingRedirect) {
    dispatch({ type: 'SET_PENDING_REDIRECT', payload: null });
    navigate(pathForView(pendingRedirect) ?? paths.search());
  } else if (dialogsNow().pendingSubscription) {
    setTimeout(() => navigate(paths.pricing()), 500);
  } else {
    returnAfterSignIn(); // back to the page the sign-in window was opened over
  }
};

const signOut = async (request: () => Promise<unknown>) => {
  await request();
  socketService.disconnect();
  dispatch({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: false, user: null } });
  conversationActions.clear();
};

/**
 * Sign-in, sign-up, sign-out, password reset, social sign-in and profile saves:
 * plain functions over the auth feature's session store (same requests and
 * session changes as the old AppContext actions).
 */
export const sessionFlows = {
  async checkAuthStatus(): Promise<void> {
    const hasSession = hasLikelyValidSession();
    const hasToken = !!tokenService.getAccessToken();
    // Nothing to restore: no loading screen and no requests for visitors.
    if (!hasSession && !hasToken) return;

    dispatch({ type: 'AUTH_CHECK_START' });
    // Refresh silently only when a session hint says the refresh cookie is likely there.
    if (!hasToken && hasSession) await tokenService.forceRefresh();

    const user = await apiCheckAuth();
    dispatch({ type: 'AUTH_CHECK_COMPLETE', payload: { isAuthenticated: !!user, user } });
    if (user) {
      await loadData();
      startSession(user.id);
    }
  },

  async login(emailOrPhone: string, pass: string): Promise<User> {
    const user = await apiLogin(emailOrPhone, pass);
    sessionStorage.setItem(JUST_AUTHED, 'true');
    dispatch({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: true, user } });
    await loadData();
    continueAfterAuth(user);
    return user;
  },

  async signup(email: string, pass: string, options?: SignupOptions): Promise<User> {
    const user = await apiSignup(email, pass, options);
    sessionStorage.setItem(JUST_AUTHED, 'true');
    dispatch({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: true, user } });
    applyNoUserData();
    continueAfterAuth(user);
    return user;
  },

  logout: (): Promise<void> => signOut(apiLogout),
  logoutAllDevices: (): Promise<void> => signOut(apiLogoutAllDevices),

  async requestPasswordReset(email: string): Promise<void> {
    await apiRequestPasswordReset(email);
  },

  async resetPassword(token: string, newPassword: string): Promise<User> {
    const user = await apiResetPassword(token, newPassword);
    dispatch({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: true, user } });
    await loadData();
    return user;
  },

  loginWithSocial(provider: 'google' | 'apple'): void {
    apiLoginWithSocial(provider); // redirects to the OAuth endpoint
  },

  async handleOAuthCallback(token: string, refreshToken?: string): Promise<void> {
    // SECURITY: tokens stay in memory; the user is read through the API, never from the URL.
    sessionStorage.setItem(JUST_AUTHED, 'true');
    tokenService.setAccessToken(token);
    if (refreshToken) tokenService.setRefreshToken(refreshToken);
    dispatch({ type: 'USER_DATA_LOADING' });
    try {
      const user = await apiCheckAuth();
      if (!user) throw new Error('Failed to fetch user profile');
      dispatch({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: true, user } });
      dispatch({ type: 'AUTH_CHECK_COMPLETE', payload: { isAuthenticated: true, user } });
      startSession(user.id, { token });
      applyUserData(await loadUserData());
      returnAfterSignIn();
    } catch {
      // No splash screen after a failed sign-in.
      sessionStorage.removeItem(JUST_AUTHED);
      tokenService.clearTokens();
      dispatch({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: false, user: null } });
      dispatch({ type: 'AUTH_CHECK_COMPLETE', payload: { isAuthenticated: false, user: null } });
      applyNoUserData();
    }
  },

  async updateUser(userData: Partial<User>): Promise<User> {
    const updatedUser = await apiUpdateUser(userData);
    dispatch({ type: 'UPDATE_USER', payload: updatedUser });
    return updatedUser;
  },
};
