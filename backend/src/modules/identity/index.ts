/** Identity: sign-in, sessions, passwords and email addresses of an account. See docs/security/AUTHENTICATION_SECURITY.md. */
export { authenticateToken, isCurrentSession } from './application/authenticateToken';
export { accountOf, checkSignIn, confirmPassword } from './application/credentials';
export { deviceOf, endAllSessions, removeExpiredSessions, startSession } from './application/sessions';
export { countAttempt, secondsToWait, takeAttempt } from './infrastructure/attempts';
export { signedInUser } from './presentation/signedInUser';
export { changePasswordHandler, forgotPasswordHandler, resetPasswordHandler, setPasswordHandler, verifyPasswordHandler } from './presentation/passwordController';
export { changeEmailHandler, resendVerificationHandler, verifyEmailHandler } from './presentation/emailController';
export { loginHistoryHandler, logoutAllHandler, logoutHandler, refreshHandler, sessionsHandler } from './presentation/sessionController';
export { requireRecentPassword } from './presentation/requireRecentPassword';
