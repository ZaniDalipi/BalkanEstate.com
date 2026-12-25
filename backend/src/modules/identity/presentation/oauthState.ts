import crypto from 'crypto';
import type { CookieOptions, NextFunction, Request, Response } from 'express';
import { authLogger } from '../../../utils/logger';
import { buildFrontendRedirectUrl } from '../../../utils/redirectValidation';

/**
 * Ties the answer of Google or Apple to the browser that asked. Without it a
 * prepared link could sign a visitor in to somebody else's account.
 */

const COOKIE = 'balkan_oauth_state';
const VALID_MS = 10 * 60_000;

/** `lax`: the provider sends the person back from another site, and a strict cookie would stay behind. */
const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api/auth',
});

/** A fresh random value: kept in the browser, and sent along to the provider. */
export const rememberOAuthState = (res: Response): string => {
  const state = crypto.randomBytes(32).toString('hex');
  res.cookie(COOKIE, state, { ...cookieOptions(), maxAge: VALID_MS });
  return state;
};

export const isSameState = (kept: unknown, returned: unknown): boolean =>
  typeof kept === 'string' && typeof returned === 'string' && kept.length === 64 && kept.length === returned.length
  && Buffer.byteLength(returned) === 64 && crypto.timingSafeEqual(Buffer.from(kept), Buffer.from(returned));

/** Usable once. Anything else ends in the website's "sign-in failed" message. */
export const requireOAuthState = (error: string) => (req: Request, res: Response, next: NextFunction): void => {
  const kept: unknown = req.cookies?.[COOKIE];
  res.clearCookie(COOKIE, cookieOptions());
  if (isSameState(kept, req.query.state)) return next();
  // Without a cookie: the sign-in took longer than ten minutes, or BACKEND_URL is another host than the website calls.
  authLogger.warn(`Sign-in with a provider refused: ${kept ? 'the state does not match' : 'no state cookie'}`);
  res.redirect(buildFrontendRedirectUrl('/auth/callback', { error }));
};
