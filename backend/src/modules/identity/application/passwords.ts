import type { Request } from 'express';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import User, { type IUser } from '../../../models/User';
import { sendPasswordResetEmail } from '../../../services/emailService';
import { AppError } from '../../../shared/http';
import { authLogger } from '../../../utils/logger';
import { getFrontendUrl } from '../../../utils/redirectValidation';
import { takeAttempt } from '../infrastructure/attempts';
import { createOneTimeToken, hashOneTimeToken, isOneTimeToken } from '../infrastructure/oneTimeToken';
import { sendPasswordChangedMail } from '../infrastructure/passwordChangedMail';
import { checkNewPassword, confirmPassword } from './credentials';
import { endAllSessions } from './sessions';

const RESET_VALID_MS = 30 * 60_000;

const inBackground = (job: Promise<unknown>, what: string): void => {
  job.catch((error: unknown) => authLogger.error(`${what} failed:`, error));
};

/**
 * Mails a reset link when the address has a password account. The caller gets
 * the same answer in every case and does not wait for the mail, so neither the
 * words nor the time tell whether the account exists.
 */
export const requestPasswordReset = async (address: string, req: Request): Promise<void> => {
  if (!(await takeAttempt('mail.password_reset', address))) return;
  const user = await User.findOne({ email: address });
  if (!user?.password) return;

  const { token, hash } = createOneTimeToken();
  await User.updateOne({ _id: user._id }, { $set: { resetPasswordToken: hash, resetPasswordExpires: new Date(Date.now() + RESET_VALID_MS) } });
  recordSecurityEvent({ type: 'auth.password_reset_requested', userId: String(user._id), req });
  inBackground(
    sendPasswordResetEmail({ email: user.email, userName: user.name, resetUrl: `${getFrontendUrl()}/reset-password?token=${token}` }),
    'Sending a password reset mail',
  );
};

/**
 * Sets the new password. The password is judged before the link is used up, so
 * a weak one can be corrected on the same page.
 */
export const resetPassword = async (token: unknown, newPassword: unknown, req: Request): Promise<IUser> => {
  const refused = AppError.badRequest('INVALID_RESET_TOKEN', 'Invalid or expired reset token');
  if (!isOneTimeToken(token)) throw refused;
  const link = { resetPasswordToken: hashOneTimeToken(token), resetPasswordExpires: { $gt: new Date() } };
  const owner = await User.findOne(link);
  if (!owner) throw refused;
  const password = checkNewPassword(newPassword, owner);

  // Whoever takes the link off the account first is the only one to use it.
  const user = await User.findOneAndUpdate({ _id: owner._id, ...link }, { $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 } }, { new: true });
  if (!user) throw refused;
  user.password = password;
  if (!user.isEmailVerified) {
    // The link proves the address. A Google or Apple link from before may be somebody else's.
    user.isEmailVerified = true;
    user.provider = 'local';
    user.providerId = undefined;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
  }
  await user.save();
  await endAllSessions(String(user._id), 'password_reset');
  recordSecurityEvent({ type: 'auth.password_reset_completed', userId: String(user._id), req });
  return user;
};

export const changePassword = async (user: IUser, currentPassword: unknown, newPassword: unknown, req: Request): Promise<void> => {
  if (!currentPassword || !newPassword) throw AppError.badRequest('MISSING_FIELDS', 'Current password and new password are required');
  if (!user.password) throw AppError.badRequest('NO_PASSWORD', 'You don\'t have a password set. Use the set password option first.');
  await confirmPassword(user, currentPassword, req, { message: 'Current password is incorrect' });
  if (currentPassword === newPassword) throw AppError.badRequest('SAME_PASSWORD', 'New password must be different from current password', 'newPassword');
  user.password = checkNewPassword(newPassword, user);
  await user.save();
  await endAllSessions(String(user._id), 'password_changed');
  recordSecurityEvent({ type: 'auth.password_changed', userId: String(user._id), req });
  inBackground(sendPasswordChangedMail({ email: user.email, name: user.name }), 'Sending a password changed mail');
};

/** The first password of an account that signs in with Google or Apple. */
export const setFirstPassword = async (user: IUser, newPassword: unknown, req: Request): Promise<void> => {
  if (!newPassword) throw AppError.badRequest('MISSING_FIELDS', 'New password is required', 'newPassword');
  if (user.password) throw AppError.badRequest('HAS_PASSWORD', 'You already have a password. Use change password instead.');
  user.password = checkNewPassword(newPassword, user);
  await user.save();
  recordSecurityEvent({ type: 'auth.password_changed', userId: String(user._id), req, details: { first: true } });
  inBackground(sendPasswordChangedMail({ email: user.email, name: user.name }), 'Sending a password changed mail');
};
