# auth

Sign-in, sign-up, sessions, password reset and email verification. A layered
feature (see `docs/architecture/FEATURE_MODULE_GUIDE.md`).

```
src/features/auth/
  index.ts                     public API: the session calls, authKeys, readOAuthProviders
  AuthModal.lazy.ts            the sign-in window (lazy)
  EmailVerificationRequired.lazy.ts
  SessionExpiredModal.lazy.ts
  ResetPasswordPage.page.ts    /reset-password
  VerifyEmailPage.page.ts      /verify-email
  domain/                      passwordRules, authValidation, oauthProviders, embeddedWebView
  data/                        authApi (every /auth request), authKeys
  presentation/
    components/                AuthModal (+ auth-modal/), ResetPasswordPage (+ reset-password/),
                               VerifyEmailPage (+ verify-email/), banners, SocialLoginPopup, AuthCard
    hooks/                     useAuthFields, useAuthActions, useSocialSignIn, useOAuthProviders,
                               usePhoneCountryCode, useResendVerification, useRememberSignInOrigin
  tests/                       characterization tests of the flows, domain unit tests
```

- All requests go through the shared HTTP client (`src/infrastructure/api`): the access
  token stays in memory, the refresh token is an httpOnly cookie, a failed refresh fires
  `session-expired`.
- The signed-in user still lives in `context/AppContext` (`login`, `signup`, `logout`,
  `checkAuthStatus` …), which calls this feature's `index.ts`. Moving that state out of
  `AppContext` is planned for B9.
- Validation returns messages through the translator it is given, English otherwise.
