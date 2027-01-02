/** Identity: sign-in, sessions, passwords and email addresses of an account. See docs/security/AUTHENTICATION_SECURITY.md. */
export { authenticateToken, isCurrentSession } from './application/authenticateToken';
export { accountOf, checkSignIn, confirmPassword, tooManyAttempts } from './application/credentials';
export { signInWithProvider, type ExternalProfile } from './application/externalSignIn';
export { allowNewAccount } from './application/newAccount';
export { forgetSecondFactor, removeSecondFactor } from './application/secondFactor';
export { recordSignIn } from './application/signInHistory';
export { deviceOf, endAllSessions, removeExpiredSessions, startSession } from './application/sessions';
export { countAttempt, secondsToWait, takeAttempt } from './infrastructure/attempts';
export { internationalPhone, phoneAfter, phoneProblem } from './domain/accountPhone';
export { needsSecondStep } from './domain/secondStepPolicy';
export { rememberOAuthState, requireOAuthState } from './presentation/oauthState';
export { openSession } from './presentation/openSession';
export { signedInUser } from './presentation/signedInUser';
export { changePasswordHandler, forgotPasswordHandler, resetPasswordHandler, setPasswordHandler, verifyPasswordHandler } from './presentation/passwordController';
export { changeEmailHandler, resendVerificationHandler, verifyEmailHandler } from './presentation/emailController';
export { loginHistoryHandler, logoutAllHandler, logoutHandler, refreshHandler, sessionsHandler } from './presentation/sessionController';
export {
  confirmSecondStepHandler, renewRecoveryCodesHandler, replaceSecondStepHandler, resetUserSecondStepHandler,
  secondStepStatusHandler, setupSecondStepHandler, userSecondStepHandler, verifySecondStepHandler,
} from './presentation/secondStepController';
export { confirmChangeHandler, requireConfirmedChange } from './presentation/confirmedChange';
