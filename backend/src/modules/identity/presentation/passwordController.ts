import type { Request, Response } from 'express';
import User from '../../../models/User';
import { AppError, handle } from '../../../shared/http';
import { email, readFields } from '../../../shared/validation';
import { clearRefreshTokenCookie, setRefreshTokenCookie } from '../../../utils/cookieUtils';
import { accountOf, confirmPassword } from '../application/credentials';
import { changePassword, requestPasswordReset, resetPassword, setFirstPassword } from '../application/passwords';
import { deviceOf, startSession } from '../application/sessions';
import { accountSummary } from './accountSummary';

export const forgotPasswordHandler = handle(async (req: Request, res: Response) => {
  const { email: address } = readFields(req.body, { email: email() });
  await requestPasswordReset(address, req);
  res.json({ message: 'If an account with that email exists, a password reset link has been sent.' });
}, 'Error processing request');

export const resetPasswordHandler = handle(async (req: Request, res: Response) => {
  const { token, newPassword } = req.body ?? {};
  if (!token || !newPassword) throw AppError.badRequest('MISSING_FIELDS', 'Token and new password are required');
  const user = await resetPassword(token, newPassword, req);
  const tokens = await startSession(user, deviceOf(req));
  setRefreshTokenCookie(res, tokens.refreshToken);
  res.json({ message: 'Password reset successful', accessToken: tokens.accessToken, user: accountSummary(user) });
}, 'Error resetting password');

export const verifyPasswordHandler = handle(async (req: Request, res: Response) => {
  const user = await accountOf(req);
  if (!req.body?.password) throw AppError.badRequest('MISSING_FIELDS', 'Password is required', 'password');
  if (!user.password) throw AppError.notFound('User not found');
  await confirmPassword(user, req.body.password, req);
  await User.updateOne({ _id: user._id }, { $set: { passwordConfirmedAt: new Date() } });
  res.json({ verified: true });
}, 'Password verification failed');

export const changePasswordHandler = handle(async (req: Request, res: Response) => {
  await changePassword(await accountOf(req), req.body?.currentPassword, req.body?.newPassword, req);
  clearRefreshTokenCookie(res);
  res.json({ message: 'Password changed successfully. You have been logged out of all devices for security.' });
}, 'Error changing password');

export const setPasswordHandler = handle(async (req: Request, res: Response) => {
  await setFirstPassword(await accountOf(req), req.body?.newPassword, req);
  res.json({ message: 'Password set successfully. You can now log in with your email and password.' });
}, 'Error setting password');
