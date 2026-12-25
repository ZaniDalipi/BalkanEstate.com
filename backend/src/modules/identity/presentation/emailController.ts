import type { Request, Response } from 'express';
import { sendWelcomeEmail } from '../../../services/emailVerificationService';
import { AppError, handle } from '../../../shared/http';
import { email, readFields } from '../../../shared/validation';
import { clearRefreshTokenCookie } from '../../../utils/cookieUtils';
import { authLogger } from '../../../utils/logger';
import { accountOf } from '../application/credentials';
import { changeEmailAddress, requestVerificationMail, verifyEmailAddress } from '../application/emailAddress';
import { openSession } from './openSession';
import { signedInUser } from './signedInUser';

export const verifyEmailHandler = handle(async (req: Request, res: Response) => {
  if (!req.body?.token) throw AppError.badRequest('MISSING_FIELDS', 'Verification token is required', 'token');
  const user = await verifyEmailAddress(req.body.token);
  sendWelcomeEmail(user).catch((error: unknown) => authLogger.error('Sending a welcome mail failed:', error));
  const session = await openSession(user, req, res);
  const answer = { success: true, message: 'Email verified successfully' };
  res.json(session.ok === false ? { ...answer, secondStep: session.secondStep } : { ...answer, accessToken: session.accessToken, user: signedInUser(user) });
}, 'Error verifying email');

export const resendVerificationHandler = handle(async (req: Request, res: Response) => {
  const { email: address } = readFields(req.body, { email: email() });
  await requestVerificationMail(address);
  res.json({ message: 'If an account exists with this email, a verification link has been sent.' });
}, 'Error resending verification email');

export const changeEmailHandler = handle(async (req: Request, res: Response) => {
  const user = await accountOf(req);
  const { newEmail } = readFields(req.body, { newEmail: email() });
  await changeEmailAddress(user, newEmail, req.body?.password, req);
  clearRefreshTokenCookie(res);
  res.json({ message: 'Email changed successfully. Please verify your new email address to continue.', requiresVerification: true });
}, 'Failed to change email');
