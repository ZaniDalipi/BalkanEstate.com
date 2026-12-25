import type { Request, Response } from 'express';
import User from '../../../models/User';
import { AppError, handle } from '../../../shared/http';
import { clearRefreshTokenCookie, getRefreshTokenFromRequest, setRefreshTokenCookie } from '../../../utils/cookieUtils';
import { continueSession, deviceOf, endAllSessions, endSession, listSessions, maskIp } from '../application/sessions';

const accountId = (req: Request): string => {
  if (!req.user) throw AppError.unauthorized('Not authorized');
  return String(req.user._id);
};

export const refreshHandler = handle(async (req: Request, res: Response) => {
  const token = getRefreshTokenFromRequest(req);
  if (typeof token !== 'string' || !token) throw AppError.badRequest('MISSING_REFRESH_TOKEN', 'Refresh token is required');
  const tokens = await continueSession(token, deviceOf(req));
  if (!tokens) {
    clearRefreshTokenCookie(res);
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Invalid or expired refresh token');
  }
  setRefreshTokenCookie(res, tokens.refreshToken);
  res.json({ accessToken: tokens.accessToken });
}, 'Error refreshing token');

export const logoutHandler = handle(async (req: Request, res: Response) => {
  const token = getRefreshTokenFromRequest(req);
  if (typeof token === 'string' && token) await endSession(accountId(req), token);
  clearRefreshTokenCookie(res);
  res.json({ message: 'Logged out successfully' });
}, 'Error logging out');

export const logoutAllHandler = handle(async (req: Request, res: Response) => {
  await endAllSessions(accountId(req), 'logout_all');
  clearRefreshTokenCookie(res);
  res.json({ message: 'Logged out from all devices successfully' });
}, 'Error logging out');

export const sessionsHandler = handle(async (req: Request, res: Response) => {
  res.json({ sessions: await listSessions(accountId(req)) });
}, 'Error fetching sessions');

export const loginHistoryHandler = handle(async (req: Request, res: Response) => {
  const user = await User.findById(accountId(req)).select('loginHistory').lean();
  if (!user) throw AppError.notFound('User not found');
  const loginHistory = [...(user.loginHistory ?? [])]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .map((entry) => ({
      timestamp: entry.timestamp,
      success: entry.success,
      ipAddress: maskIp(entry.ipAddress),
      deviceInfo: entry.deviceInfo,
      failureReason: entry.failureReason,
    }));
  res.json({ loginHistory, total: loginHistory.length });
}, 'Error fetching login history');
