/**
 * auth: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { authKeys } from './data/authKeys';
export { readOAuthProviders } from './domain/oauthProviders';
export type { OAuthProviders, SocialProvider } from './domain/oauthProviders';
export { fetchCurrentUser } from './data/authApi';
export { changeEmail, changePassword, getLoginHistory, setPasswordForSocialUser, switchRole } from './data/authApi';
export {
  checkAuth, login, loginWithSocial, logout, logoutAllDevices, requestPasswordReset, resetPassword, signup, updateUser,
} from './data/authApi';
export type { SignupOptions } from './data/authApi';
export type { SwitchRoleData } from './data/authApi';
export { sessionReducer, signedOutSession } from './domain/sessionState';
export type { SessionAction, SessionState } from './domain/sessionState';
export { dispatchSession, resetSession, sessionNow, useSession, useSessionValue } from './presentation/session/sessionStore';
export { useAccountBoundary } from './presentation/hooks/useAccountBoundary';
