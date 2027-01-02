// The account's requests: sign-in, sign-up, sessions, passwords, email
// verification, social sign-in and the profile. Credentials are encrypted in
// the body and the answers are encrypted (`encryptResponse`), as before.
import { apiRequest } from '@/src/infrastructure/api';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { API_URL } from '@/src/infrastructure/api/config';
import { encryptSensitiveFields } from '@/src/infrastructure/api/payloadEncryption';
import type { User, UserRole, LoginHistoryEntry } from '@/src/shared/types';
import { NO_OAUTH_PROVIDERS, readOAuthProviders, type OAuthProviders } from '../domain/oauthProviders';

// --- Authentication API ---

/**
 * The signed-in user from `/auth/me`. Unlike `checkAuth`, a failure is thrown
 * and the session is left alone (used to refresh the user after a payment).
 */
export const fetchCurrentUser = (): Promise<{ user: User }> =>
  apiRequest<{ user: User }>('/auth/me', { requiresAuth: true, encryptResponse: true });

export const checkAuth = async (): Promise<User | null> => {
  try {
    const token = tokenService.getAccessToken();
    if (!token) return null;

    const response = await apiRequest<{ user: User }>('/auth/me', { requiresAuth: true, encryptResponse: true });
    return response.user;
  } catch {
    tokenService.clearTokens();
    return null;
  }
};

export const login = async (emailOrPhone: string, password: string): Promise<User> => {
  const isEmail = emailOrPhone.includes('@');
  const rawBody = isEmail
    ? { email: emailOrPhone, password }
    : { phone: emailOrPhone, password };

  // Encrypt sensitive fields before sending
  const body = await encryptSensitiveFields(rawBody, ['email', 'phone', 'password']);

  const response = await apiRequest<{
    user: User;
    accessToken?: string;
    refreshToken?: string;
    token?: string;
  }>('/auth/login', {
    method: 'POST',
    body,
    encryptResponse: true,
  });

  const accessToken = response.accessToken || response.token;

  if (accessToken) {
    tokenService.setAccessToken(accessToken);
  }
  // Refresh token is handled via httpOnly cookie set by the backend.

  return response.user;
};

export interface SignupOptions {
  name?: string;
  phone?: string;
  role?: 'buyer' | 'private_seller' | 'agent';
  licenseNumber?: string;
  agencyInvitationCode?: string;
}

export const signup = async (
  email: string,
  password: string,
  options?: SignupOptions
): Promise<User> => {
  const rawBody = {
    email,
    password,
    name: options?.name || email.split('@')[0],
    phone: options?.phone || '',
    role: options?.role || 'buyer',
    licenseNumber: options?.licenseNumber,
    agencyInvitationCode: options?.agencyInvitationCode,
  };

  // Encrypt sensitive fields before sending
  const body = await encryptSensitiveFields(rawBody, ['email', 'password', 'phone']);

  const response = await apiRequest<{
    user: User;
    accessToken?: string;
    refreshToken?: string;
    token?: string;
  }>('/auth/signup', {
    method: 'POST',
    body,
    encryptResponse: true,
  });

  const accessToken = response.accessToken || response.token;

  if (accessToken) {
    tokenService.setAccessToken(accessToken);
  }
  // Refresh token is handled via httpOnly cookie set by the backend.

  return response.user;
};

export const logout = async (): Promise<void> => {
  try {
    // Refresh token is sent via httpOnly cookie automatically
    await apiRequest('/auth/logout', {
      method: 'POST',
      requiresAuth: true,
      body: {},
    });
  } catch {
    // Silently handle logout errors - tokens will be cleared regardless
  }

  tokenService.clearTokens();
};

export const logoutAllDevices = async (): Promise<void> => {
  try {
    await apiRequest('/auth/logout-all', {
      method: 'POST',
      requiresAuth: true,
    });
  } catch {
    // Silently handle logout errors - tokens will be cleared regardless
  }

  tokenService.clearTokens();
};

export const getLoginHistory = async (): Promise<LoginHistoryEntry[]> => {
  const response = await apiRequest<{ loginHistory: LoginHistoryEntry[]; total: number }>(
    '/auth/login-history',
    { requiresAuth: true, encryptResponse: true }
  );
  return response.loginHistory;
};

export const requestPasswordReset = async (
  email: string
): Promise<{ message: string; resetToken?: string }> => {
  const body = await encryptSensitiveFields({ email }, ['email']);
  return apiRequest<{ message: string; resetToken?: string }>('/auth/forgot-password', {
    method: 'POST',
    body,
    encryptResponse: true,
  });
};

export const resetPassword = async (token: string, newPassword: string): Promise<User> => {
  const body = await encryptSensitiveFields({ token, newPassword }, ['newPassword']);
  const response = await apiRequest<{
    user: User;
    accessToken?: string;
    refreshToken?: string;
    token?: string;
  }>('/auth/reset-password', {
    method: 'POST',
    body,
    encryptResponse: true,
  });

  const accessToken = response.accessToken || response.token;

  if (accessToken) {
    tokenService.setAccessToken(accessToken);
  }
  // Refresh token is handled via httpOnly cookie set by the backend.

  return response.user;
};

// --- Email verification ---

/** Confirms the address from the emailed link; a verified account may come back signed in. */
export const verifyEmail = async (
  token: string,
): Promise<{ success: boolean; message: string; user?: User; accessToken?: string }> => {
  const response = await apiRequest<{ success: boolean; message: string; user?: User; accessToken?: string; refreshToken?: string }>(
    '/auth/verify-email',
    { method: 'POST', body: { token }, encryptResponse: true },
  );
  if (response.accessToken) {
    tokenService.setAccessToken(response.accessToken);
  }
  // Refresh token is handled via httpOnly cookie set by the backend.
  return response;
};

/** Sends the verification email again. */
export const resendVerificationEmail = (email: string): Promise<{ success: boolean; message: string }> =>
  apiRequest<{ success: boolean; message: string }>('/auth/resend-verification', { method: 'POST', body: { email } });

export const changePassword = async (
  currentPassword: string,
  newPassword: string
): Promise<{ message: string }> => {
  const body = await encryptSensitiveFields({ currentPassword, newPassword }, ['currentPassword', 'newPassword']);
  const response = await apiRequest<{ message: string }>('/auth/change-password', {
    method: 'POST',
    requiresAuth: true,
    body,
    encryptResponse: true,
  });

  tokenService.clearTokens();
  return response;
};

/** Changing the email signs the user out everywhere until the new address is verified. */
/** `password`: the account's current one; accounts that sign in with Google or Apple have none. */
export const changeEmail = async (newEmail: string, password?: string): Promise<{ message: string; requiresVerification: boolean }> => {
  const body = await encryptSensitiveFields(
    { newEmail, ...(password ? { password } : {}) },
    password ? ['newEmail', 'password'] : ['newEmail'],
  );
  const response = await apiRequest<{ message: string; requiresVerification: boolean }>('/auth/change-email', {
    method: 'POST',
    requiresAuth: true,
    body,
    encryptResponse: true,
  });

  tokenService.clearTokens();
  return response;
};

/** A password for an account that signs in with Google or Apple, so it can also sign in with email. */
export const setPasswordForSocialUser = async (newPassword: string): Promise<{ message: string }> => {
  const body = await encryptSensitiveFields({ newPassword }, ['newPassword']);
  return apiRequest<{ message: string }>('/auth/set-password', {
    method: 'POST',
    requiresAuth: true,
    body,
    encryptResponse: true,
  });
};

// --- OAuth ---

/** The social sign-ins the server offers; none when the list can't be read. */
export const getAvailableOAuthProviders = async (): Promise<OAuthProviders> => {
  try {
    return readOAuthProviders(await apiRequest<unknown>('/auth/oauth/providers'));
  } catch {
    return NO_OAUTH_PROVIDERS;
  }
};

export const getOAuthUrl = (provider: 'google' | 'facebook' | 'apple'): string => {
  // Ensure we have a valid absolute URL for OAuth redirects
  let baseUrl = API_URL.replace('/api', '');

  // If the URL doesn't start with http:// or https://, use production fallback
  if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
    baseUrl = 'https://api.balkanestateai.com';
  }

  return `${baseUrl}/api/auth/${provider}`;
};

// Tracks an in-flight OAuth redirect so any duplicate trigger is ignored
// silently instead of firing a second navigation / flashing another loading state.
let oauthRedirectInFlight = false;

export const loginWithSocial = (provider: 'google' | 'facebook' | 'apple'): void => {
  // If a redirect is already underway, silently do nothing.
  if (oauthRedirectInFlight) return;
  oauthRedirectInFlight = true;
  // Safety valve: allow a genuine retry later if navigation was blocked.
  setTimeout(() => { oauthRedirectInFlight = false; }, 5000);
  // Use replace() so the transient "Redirecting…" page is not left in history;
  // a back navigation to it would re-fire its auto-redirect and re-trigger OAuth.
  window.location.replace(getOAuthUrl(provider));
};

// --- Profile ---

/** Saves profile fields (any of the user's fields; the server ignores the rest). */
export const updateUser = async (userData: Partial<Record<keyof User, unknown>>): Promise<User> => {
  const response = await apiRequest<{ user: User }>('/auth/profile', {
    method: 'PUT',
    body: userData,
    requiresAuth: true,
    encryptResponse: true,
  });
  return response.user;
};

// --- Role Switching ---

export interface SwitchRoleData {
  licenseNumber?: string;
  licenseCountry?: string;
  phone?: string;
  agencyInvitationCode?: string;
  agentId?: string;
  selectedAgencyId?: string;
  languages?: string[];
}

export const switchRole = async (
  role: UserRole,
  licenseData?: SwitchRoleData
): Promise<User> => {
  const response = await apiRequest<{ user: User; message: string }>('/auth/switch-role', {
    method: 'POST',
    body: { role, ...licenseData },
    requiresAuth: true,
    encryptResponse: true,
  });
  return response.user;
};
