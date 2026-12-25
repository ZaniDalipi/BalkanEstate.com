import type { Request } from 'express';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import type { IUser } from '../../../models/User';
import { AppError } from '../../../shared/http';
import { decryptField, encryptField, isEncrypted } from '../../../utils/fieldEncryption';
import { createRecoveryCodes, hashRecoveryCode, readRecoveryCode } from '../domain/recoveryCodes';
import { createTotpSecret, matchingStep, otpauthUrl } from '../domain/totp';
import { countAttempt, forgetAttempts, secondsToWait } from '../infrastructure/attempts';
import SecondFactor, { type ISecondFactor } from '../infrastructure/models/SecondFactor';
import { sendSecondStepMail } from '../infrastructure/secondStepMail';
import { tooManyAttempts } from './credentials';
import { endAllSessions } from './sessions';

/** The second step of an admin's sign-in: an authenticator app, with recovery codes for when it is lost. */

const CHECK_TAKES_AT_MOST_MS = 10_000;
const idOf = (user: IUser): string => String(user._id);
const wrongCode = (): AppError => AppError.badRequest('INCORRECT_CODE', 'This code is not correct. Please try again.', 'code');

const readSecret = (factor: Pick<ISecondFactor, 'secret'>): string => {
  const secret = decryptField(factor.secret);
  // decryptField answers with its input when the key is another one.
  if (isEncrypted(secret)) throw new Error('A two-step secret cannot be decrypted: was FIELD_ENCRYPTION_KEY changed?');
  return secret;
};

export interface SecondFactorStatus { enabled: boolean; since?: Date; recoveryCodesLeft: number }

export const secondFactorStatus = async (userId: string): Promise<SecondFactorStatus> => {
  const factor = await SecondFactor.findOne({ userId, confirmedAt: { $exists: true } }).lean();
  return { enabled: !!factor, since: factor?.confirmedAt, recoveryCodesLeft: factor?.recoveryCodes.length ?? 0 };
};

const alreadySetUp = (): AppError => AppError.conflict('SECOND_STEP_ALREADY_SET_UP', 'Two-step sign-in is already set up. Please enter a code from your app.');

/** Starts connecting an app. Always with a new secret: an earlier one may have been seen by whoever started before. */
export const startEnrolment = async (user: IUser): Promise<{ secret: string; otpauthUrl: string }> => {
  const userId = idOf(user);
  const secret = createTotpSecret();
  try {
    await SecondFactor.updateOne(
      { userId, confirmedAt: { $exists: false } },
      { $set: { secret: encryptField(secret), lastStep: 0, recoveryCodes: [] } },
      { upsert: true },
    );
  } catch (error) {
    // The account has a confirmed app, so the upsert met the unique index.
    if ((error as { code?: number }).code === 11000) throw alreadySetUp();
    throw error;
  }
  return { secret, otpauthUrl: otpauthUrl(secret, user.email) };
};

const freshCodes = (userId: string) => {
  const codes = createRecoveryCodes();
  return { codes, hashes: codes.map((code) => hashRecoveryCode(userId, code)) };
};

/** The first right code connects the app. Answers the recovery codes, which are shown this once. */
export const finishEnrolment = async (user: IUser, code: unknown, req: Request): Promise<string[]> => {
  const userId = idOf(user);
  const factor = await SecondFactor.findOne({ userId }).lean();
  if (factor?.confirmedAt) throw alreadySetUp();
  const step = factor && typeof code === 'string' ? matchingStep(readSecret(factor), code.replace(/\s/g, ''), Date.now()) : null;
  if (!factor || step === null) throw wrongCode();

  const { codes, hashes } = freshCodes(userId);
  // Only while it is still the same unconfirmed secret: of two people at once, one connects their app.
  const confirmed = await SecondFactor.updateOne(
    { userId, secret: factor.secret, confirmedAt: { $exists: false } },
    { $set: { confirmedAt: new Date(), lastStep: step, recoveryCodes: hashes } },
  );
  if (confirmed.modifiedCount !== 1) throw wrongCode();
  recordSecurityEvent({ type: 'auth.second_step_enabled', userId, req });
  sendSecondStepMail(user, 'enabled');
  return codes;
};

const useAppCode = async (userId: string, factor: ISecondFactor, code: string): Promise<boolean> => {
  const step = matchingStep(readSecret(factor), code, Date.now());
  if (step === null) return false;
  const used = await SecondFactor.updateOne({ userId, lastStep: { $lt: step } }, { $set: { lastStep: step } });
  return used.modifiedCount === 1;
};

const useRecoveryCode = async (user: IUser, code: string, req: Request): Promise<boolean> => {
  const userId = idOf(user);
  const hash = hashRecoveryCode(userId, code);
  const used = await SecondFactor.updateOne({ userId, recoveryCodes: hash }, { $pull: { recoveryCodes: hash } });
  if (used.modifiedCount !== 1) return false;
  recordSecurityEvent({ type: 'auth.recovery_code_used', userId, req });
  sendSecondStepMail(user, 'recovery_code_used');
  return true;
};

/**
 * Accepts a code of the app or a recovery code, once. Six digits are few, so
 * codes are tried one after the other and a try counts before it is judged: a
 * thousand requests at the same moment get no more tries than one person.
 */
export const passSecondStep = async (user: IUser, given: unknown, req: Request): Promise<void> => {
  const userId = idOf(user);
  const now = Date.now();
  const factor = await SecondFactor.findOneAndUpdate(
    { userId, confirmedAt: { $exists: true }, $or: [{ busyUntil: { $exists: false } }, { busyUntil: { $lte: new Date(now) } }] },
    { $set: { busyUntil: new Date(now + CHECK_TAKES_AT_MOST_MS) } },
    { new: true },
  ).lean();
  if (!factor) {
    if ((await secondFactorStatus(userId)).enabled) throw AppError.tooMany('Please try again in a moment.');
    throw new AppError(409, 'SECOND_STEP_NOT_SET_UP', 'Two-step sign-in is not set up yet');
  }
  try {
    const wait = await secondsToWait('second_step.code', userId);
    if (wait > 0) throw tooManyAttempts(wait);
    const nextWait = await countAttempt('second_step.code', userId);

    const typed = typeof given === 'string' ? given.slice(0, 40) : '';
    const recovery = readRecoveryCode(typed);
    const right = recovery ? await useRecoveryCode(user, recovery, req) : await useAppCode(userId, factor, typed.replace(/\s/g, ''));
    if (!right) {
      recordSecurityEvent({ type: 'auth.second_step_failed', userId, req, details: { waitSeconds: nextWait } });
      if (nextWait > 0) throw tooManyAttempts(nextWait);
      throw wrongCode();
    }
    await forgetAttempts('second_step.code', userId);
  } finally {
    await SecondFactor.updateOne({ userId }, { $unset: { busyUntil: 1 } });
  }
};

/** A new set of recovery codes; the old ones stop working. */
export const renewRecoveryCodes = async (user: IUser, code: unknown, req: Request): Promise<string[]> => {
  await passSecondStep(user, code, req);
  const { codes, hashes } = freshCodes(idOf(user));
  await SecondFactor.updateOne({ userId: user._id, confirmedAt: { $exists: true } }, { $set: { recoveryCodes: hashes } });
  recordSecurityEvent({ type: 'auth.recovery_codes_renewed', userId: idOf(user), req });
  return codes;
};

/** Takes the app off the account and signs out everywhere. The next sign-in connects an app again. */
export const removeSecondFactor = async (user: IUser, reason: 'replaced' | 'reset_by_admin' | 'reset_by_script', by?: { userId: string; req: Request }): Promise<void> => {
  await SecondFactor.deleteOne({ userId: user._id });
  await forgetAttempts('second_step.code', idOf(user));
  await endAllSessions(idOf(user), 'second_step_removed');
  recordSecurityEvent({ type: 'auth.second_step_removed', userId: idOf(user), req: by?.req, details: { reason, by: by?.userId } });
  sendSecondStepMail(user, 'removed');
};

/** For an account that is deleted. */
export const forgetSecondFactor = async (userId: string): Promise<void> => {
  await SecondFactor.deleteOne({ userId });
};
