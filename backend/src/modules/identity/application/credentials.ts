import type { Request } from 'express';
import bcrypt from 'bcryptjs';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { clientIpOf } from '../../../infrastructure/security/clientIp';
import type { IUser } from '../../users/models';
import { accounts } from '../infrastructure/accounts';
import { AppError } from '../../../shared/http/coded';
import { passwordContainsUserInfo, validatePassword } from '../domain/passwordValidator';
import type { AttemptKind } from '../../../infrastructure/security/attemptPolicy';
import { countAttempt, forgetAttempts, secondsToWait } from '../../../infrastructure/security/attempts';

/** bcrypt reads 72 bytes; far longer input only costs time. */
export const MAX_PASSWORD_LENGTH = 128;

const tooMany = (seconds: number): AppError =>
  AppError.tooMany(`Too many attempts. Please try again in ${Math.max(1, Math.ceil(seconds / 60))} minutes.`);

/** A password hash nobody knows the password of, made once with the real cost. */
let decoy: Promise<string> | undefined;
const compareWithDecoy = async (password: string): Promise<false> => {
  decoy ??= bcrypt.hash(String(Math.random()), 12);
  await bcrypt.compare(password, await decoy);
  return false;
};

/**
 * Checks a sign-in. Wrong password, unknown account and an account without a
 * password all take as long, count the same and answer the same.
 */
export const checkSignIn = async (user: IUser | null, identifier: string, password: unknown, req: Request): Promise<boolean> => {
  const counters: [AttemptKind, string][] = [
    ['login.source', `${identifier}|${clientIpOf(req)}`],
    ['login.account', identifier],
  ];
  const waits = await Promise.all(counters.map(([kind, subject]) => secondsToWait(kind, subject)));
  if (Math.max(...waits) > 0) throw tooMany(Math.max(...waits));

  const given = typeof password === 'string' ? password.slice(0, MAX_PASSWORD_LENGTH) : '';
  const matches = user?.password ? await user.comparePassword(given) : await compareWithDecoy(given);
  if (matches) {
    await forgetAttempts(...counters[0]);
    return true;
  }
  const started = await Promise.all(counters.map(([kind, subject]) => countAttempt(kind, subject)));
  const userId = user ? String(user._id) : undefined;
  if (Math.max(...started) > 0) recordSecurityEvent({ type: 'auth.account_locked', userId, req, details: { waitSeconds: Math.max(...started) } });
  return false;
};

/** Asks a signed-in user for their password again. An account without one (Google, Apple) has nothing to ask. */
export const confirmPassword = async (user: IUser, password: unknown, req: Request, message = 'Incorrect password'): Promise<void> => {
  if (!user.password) return;
  const userId = String(user._id);
  const wait = await secondsToWait('password.confirm', userId);
  if (wait > 0) throw tooMany(wait);
  if (typeof password === 'string' && password.length <= MAX_PASSWORD_LENGTH && await user.comparePassword(password)) {
    await forgetAttempts('password.confirm', userId);
    return;
  }
  await countAttempt('password.confirm', userId);
  recordSecurityEvent({ type: 'auth.login_failed', userId, req, details: { step: 'password.confirm' } });
  throw new AppError(401, 'INCORRECT_PASSWORD', message);
};

/** The rules for a new password; the answer lists the unmet ones in `errors`. */
export const checkNewPassword = (password: unknown, user: Pick<IUser, 'email' | 'name'>): string => {
  if (typeof password !== 'string' || password.length > MAX_PASSWORD_LENGTH) {
    throw AppError.badRequest('WEAK_PASSWORD', 'Password does not meet security requirements', 'newPassword');
  }
  const strength = validatePassword(password);
  if (!strength.isValid) {
    throw new AppError(400, 'WEAK_PASSWORD', 'Password does not meet security requirements', 'newPassword', { errors: strength.errors });
  }
  if (passwordContainsUserInfo(password, [user.email.split('@')[0], user.name])) {
    throw AppError.badRequest('PASSWORD_CONTAINS_USER_INFO', 'Password should not contain your email or name', 'newPassword');
  }
  return password;
};

export const accountOf = async (req: Request): Promise<IUser> => {
  if (!req.user) throw AppError.unauthorized('Not authorized');
  const user = await accounts().findById(req.user._id);
  if (!user) throw AppError.notFound('User not found');
  return user;
};
