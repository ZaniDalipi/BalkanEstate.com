import type { Request } from 'express';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import type { IUser } from '../../users/models';
import { accounts } from '../infrastructure/accounts';
import { sendVerificationEmail } from './emailVerificationService';
import { AppError } from '../../../shared/http/coded';
import { authLogger } from '../../../infrastructure/logging/logger';
import { takeAttempt } from '../../../infrastructure/security/attempts';
import { hashOneTimeToken, isOneTimeToken } from '../infrastructure/oneTimeToken';
import { confirmPassword } from './credentials';
import { endAllSessions } from './sessions';

/** Marks the address as verified. One operation, so a link works once. */
export const verifyEmailAddress = async (token: unknown): Promise<IUser> => {
  const user = isOneTimeToken(token)
    ? await accounts().findOneAndUpdate(
      { emailVerificationToken: hashOneTimeToken(token), emailVerificationExpires: { $gt: new Date() } },
      { $set: { isEmailVerified: true }, $unset: { emailVerificationToken: 1, emailVerificationExpires: 1 } },
      { new: true },
    )
    : null;
  if (!user) throw AppError.badRequest('INVALID_VERIFICATION_TOKEN', 'Invalid or expired verification token');
  return user;
};

/** The same answer for unknown, verified and waiting addresses; see requestPasswordReset. */
export const requestVerificationMail = async (address: string): Promise<void> => {
  if (!(await takeAttempt('mail.verification', address))) return;
  const user = await accounts().findOne({ email: address });
  if (!user || user.isEmailVerified) return;
  sendVerificationEmail(user).catch((error: unknown) => authLogger.error('Sending a verification mail failed:', error));
};

/**
 * Moves the account to another address. Whoever owns the address can reset the
 * password, so this asks for the password first and signs out every device.
 */
export const changeEmailAddress = async (user: IUser, address: string, password: unknown, req: Request): Promise<void> => {
  if (user.email === address) throw AppError.badRequest('SAME_EMAIL', 'New email is the same as your current email', 'newEmail');
  await confirmPassword(user, password, req);
  if (!(await takeAttempt('email.change', String(user._id)))) throw AppError.tooMany('Too many attempts. Please try again later.');
  const taken = new AppError(409, 'EMAIL_TAKEN', 'This email is already in use by another account', 'newEmail');
  if (await accounts().exists({ email: address })) throw taken;

  user.email = address;
  user.isEmailVerified = false;
  // A reset link that went to the old address must not work any more.
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save().catch((error: { code?: number }) => { throw error.code === 11000 ? taken : error; });
  await endAllSessions(String(user._id), 'email_changed');
  recordSecurityEvent({ type: 'auth.email_changed', userId: String(user._id), req });
  await sendVerificationEmail(user);
};
