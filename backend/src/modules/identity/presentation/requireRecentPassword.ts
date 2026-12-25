import type { NextFunction, Request, Response } from 'express';

const VALID_FOR_MS = 10 * 60_000;

/**
 * For the most far-reaching admin actions: the password must have been
 * confirmed (POST /auth/verify-password) within the last minutes. An account
 * without a password (Google, Apple) has nothing to confirm.
 */
export const requireRecentPassword = (req: Request, res: Response, next: NextFunction): void => {
  const confirmedAt = req.user?.passwordConfirmedAt?.getTime() ?? 0;
  if (Date.now() - confirmedAt <= VALID_FOR_MS || (req.user && req.user.provider && req.user.provider !== 'local')) {
    next();
    return;
  }
  res.status(403).json({ message: 'Please confirm your password first', code: 'PASSWORD_CONFIRMATION_REQUIRED' });
};
