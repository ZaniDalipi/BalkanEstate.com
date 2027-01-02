/** Identity: sign-in, sessions, passwords and email addresses of an account. See docs/security/AUTHENTICATION_SECURITY.md. */
export { authenticateToken, isCurrentSession, type TokenIdentity } from './application/authenticateToken';
export { endAllSessions, startSession } from './application/sessions';
export { requireRecentPassword } from './presentation/requireRecentPassword';
export { isSessionAlive } from './application/liveSession';
