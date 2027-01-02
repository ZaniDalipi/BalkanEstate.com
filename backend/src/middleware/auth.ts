import { Request, Response, NextFunction } from 'express';
import { TokenExpiredError, JsonWebTokenError } from 'jsonwebtoken';
import { verifyFingerprint, generateFingerprint } from './tokenFingerprint';
import { activityLogger } from '../infrastructure/audit/activityLogger';
import { REFRESH_TOKEN_REFUSED } from '../shared/authentication/tokenErrors';
import { authenticateAccount } from '../infrastructure/security/accountAuthenticator';

// Token fingerprinting is enabled by default in production for security.
// Can be explicitly disabled via ENABLE_TOKEN_FINGERPRINT=false if needed.
const isFingerprintEnabled = (): boolean => {
  const envValue = process.env.ENABLE_TOKEN_FINGERPRINT;
  if (envValue === 'false') return false;
  if (envValue === 'true') return true;
  // Default: enabled in production, disabled in development
  return process.env.NODE_ENV === 'production';
};

const bearerToken = (req: Request): string | undefined => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
  return scheme === 'Bearer' ? token : undefined;
};

export const protect = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = bearerToken(req);
    if (!token) {
      res.status(401).json({ message: 'Not authorized, no token', code: 'NO_TOKEN' });
      return;
    }

    const identity = await authenticateAccount(token);
    if (identity.ok === false) {
      res.status(401).json(identity.code === 'USER_NOT_FOUND'
        ? { message: 'Not authorized, user not found', code: identity.code }
        : { message: 'Session expired, please login again', code: identity.code });
      return;
    }
    const { user, claims } = identity;

    // Verify fingerprint if enabled and present in token
    if (isFingerprintEnabled() && claims.fingerprint && !verifyFingerprint(req, claims.fingerprint)) {
      // Log potential token theft
      activityLogger.logSuspiciousActivity('token_fingerprint_mismatch', {
        userId: claims.id,
        expectedFingerprint: claims.fingerprint,
        actualFingerprint: generateFingerprint(req),
      }, req);
      res.status(401).json({
        message: 'Security validation failed. Please login again.',
        code: 'FINGERPRINT_MISMATCH'
      });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    // Handle specific JWT errors
    if (error instanceof TokenExpiredError) {
      res.status(401).json({
        message: 'Session expired, please login again',
        code: 'TOKEN_EXPIRED'
      });
      return;
    }

    if (error instanceof JsonWebTokenError) {
      res.status(401).json({
        message: 'Invalid token, please login again',
        code: error.message === REFRESH_TOKEN_REFUSED ? 'INVALID_TOKEN_TYPE' : 'INVALID_TOKEN'
      });
      return;
    }

    res.status(401).json({ message: 'Not authorized, token failed', code: 'AUTH_FAILED' });
  }
};

export const restrictTo = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({
        message: 'You do not have permission to perform this action',
      });
      return;
    }
    next();
  };
};

/**
 * Middleware to require email verification
 * Must be used AFTER the protect middleware
 * Returns 403 with EMAIL_NOT_VERIFIED code if user hasn't verified their email
 */
export const requireVerifiedEmail = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({ message: 'Not authorized', code: 'NO_USER' });
    return;
  }

  // OAuth users (Google, Apple) are automatically verified
  if (req.user.provider && req.user.provider !== 'local') {
    next();
    return;
  }

  // Check if email is verified
  if (!req.user.isEmailVerified) {
    res.status(403).json({
      message: 'Please verify your email address to continue',
      code: 'EMAIL_NOT_VERIFIED',
    });
    return;
  }

  next();
};

/**
 * Optional authentication middleware
 * Attaches user to request if valid token is present, but doesn't block unauthenticated requests
 */
export const optionalAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = bearerToken(req);
    if (token) {
      const identity = await authenticateAccount(token);
      if (identity.ok) req.user = identity.user;
    }

    // Always continue to next middleware, even if no token
    next();
  } catch {
    // Token invalid or expired - continue without user
    next();
  }
};
