// Auth API module
// Handles all authentication-related API calls

import { apiRequest } from '@/src/infrastructure/api';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { API_URL } from '@/src/infrastructure/api/config';
import { encryptSensitiveFields } from '@/src/infrastructure/api/payloadEncryption';
import type { User, UserRole, LoginHistoryEntry } from '@/src/shared/types';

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
  } catch (error) {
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
  const refreshToken = response.refreshToken;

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
export const changeEmail = async (newEmail: string): Promise<{ message: string; requiresVerification: boolean }> => {
  const body = await encryptSensitiveFields({ newEmail }, ['newEmail']);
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

export const getAvailableOAuthProviders = async (): Promise<{
  google: boolean;
  facebook: boolean;
  apple: boolean;
}> => {
  try {
    const response = await apiRequest<{
      providers: { google: boolean; facebook: boolean; apple: boolean };
    }>('/auth/oauth/providers');
    return response.providers;
  } catch {
    return { google: false, facebook: false, apple: false };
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

/**
 * Detects if the current browser is an embedded webview (in-app browser).
 * Google blocks OAuth requests from embedded webviews (Error 403: disallowed_useragent).
 * Common culprits: Instagram, Facebook, TikTok, Snapchat, Twitter/X in-app browsers.
 */
export const isEmbeddedWebView = (): boolean => {
  const ua = navigator.userAgent || '';
  // Instagram, Facebook (FBAN/FBAV), TikTok, Snapchat, Twitter/X, Line, WeChat, etc.
  const embeddedIndicators = [
    'FBAN', 'FBAV',         // Facebook
    'Instagram',             // Instagram
    'BytedanceWebview',      // TikTok
    'musical_ly',            // TikTok (older)
    'Snapchat',              // Snapchat
    'Twitter',               // Twitter/X
    'Line/',                 // Line
    'MicroMessenger',        // WeChat
    'LinkedIn',              // LinkedIn
  ];
  if (embeddedIndicators.some(indicator => ua.includes(indicator))) {
    return true;
  }
  // Generic WebView detection for Android and iOS
  // Android WebView sets "wv" in the UA string
  if (/; wv\)/.test(ua)) {
    return true;
  }
  // iOS: WKWebView doesn't set Safari in UA but does set AppleWebKit
  if (/iPhone|iPad|iPod/.test(ua) && /AppleWebKit/.test(ua) && !/Safari/.test(ua)) {
    return true;
  }
  return false;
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

// --- Phone Auth ---
// Phone verification is a planned feature. The backend does not yet have
// SMS sending or phone verification endpoints. When implemented, these
// functions will call POST /auth/send-phone-code, POST /auth/verify-phone-code,
// and POST /auth/complete-phone-signup respectively.

export const sendPhoneCode = async (_phone: string): Promise<void> => {
  throw new Error(
    'Phone verification is not yet available. This feature is planned for a future release.'
  );
};

export const verifyPhoneCode = async (
  _phone: string,
  _code: string
): Promise<{ user: User | null; isNew: boolean }> => {
  throw new Error(
    'Phone verification is not yet available. This feature is planned for a future release.'
  );
};

export const completePhoneSignup = async (
  _phone: string,
  _name: string,
  _email: string
): Promise<User> => {
  throw new Error(
    'Phone signup is not yet available. This feature is planned for a future release.'
  );
};

// --- Profile ---

export const updateUser = async (userData: Partial<User>): Promise<User> => {
  const response = await apiRequest<{ user: User }>('/auth/profile', {
    method: 'PUT',
    body: userData,
    requiresAuth: true,
    encryptResponse: true,
  });
  return response.user;
};

export const setPublicKey = async (publicKey: string): Promise<void> => {
  await apiRequest('/auth/set-public-key', {
    method: 'POST',
    body: { publicKey },
    requiresAuth: true,
  });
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
