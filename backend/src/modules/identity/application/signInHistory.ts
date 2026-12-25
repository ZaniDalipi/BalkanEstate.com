import type { Request } from 'express';
import type { IUser } from '../../../models/User';

const KEPT = 100;

/** Adds a sign-in to the list the person sees in their account. The caller saves the user. */
export const addToSignInHistory = (user: IUser, req: Request, failureReason?: string): void => {
  const userAgent = req.headers['user-agent'] || 'unknown';
  user.loginHistory = [...(user.loginHistory ?? []), {
    timestamp: new Date(),
    success: !failureReason,
    ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
    userAgent,
    deviceInfo: userAgent,
    ...(failureReason ? { failureReason } : {}),
  }].slice(-KEPT);
};
