import type { Request } from 'express';
import type { IUser } from '../../../models/User';
import { AppError } from '../../../shared/http';
import { CHANGE_CONFIRMATION_SECONDS, generateChangeConfirmation, verifyChangeConfirmation } from '../../../utils/jwt';
import { confirmPassword } from './credentials';
import { passSecondStep } from './secondFactor';

/**
 * An admin proves who they are again right before a change. The answer is a
 * token that only the page that asked holds, so a session stolen elsewhere
 * gains nothing from it. It is short: long enough for one change that saves in
 * several steps, not for a working day.
 */

export interface ChangeConfirmation { confirmation: string; validForSeconds: number }

const confirmWithPassword = async (user: IUser, password: unknown, req: Request): Promise<void> => {
  if (!user.password) throw AppError.badRequest('NO_PASSWORD', 'This account has no password. Please use a code from your app.', 'password');
  await confirmPassword(user, password, req, { kind: 'change.confirm' }).catch((error: unknown) => {
    // Not a 401: the website would take that for an ended session and send the password a second time.
    if (error instanceof AppError && error.code === 'INCORRECT_PASSWORD') throw AppError.badRequest('INCORRECT_PASSWORD', 'Incorrect password', 'password');
    throw error;
  });
};

/** With the password, or with a code of the authenticator app (or a recovery code). */
export const confirmChange = async (user: IUser, given: { password?: unknown; code?: unknown }, req: Request): Promise<ChangeConfirmation> => {
  if (given.code) await passSecondStep(user, given.code, req);
  else if (given.password) await confirmWithPassword(user, given.password, req);
  else throw AppError.badRequest('MISSING_FIELDS', 'A password or a code is required', 'password');
  return { confirmation: generateChangeConfirmation(String(user._id), user.sessionVersion), validForSeconds: CHANGE_CONFIRMATION_SECONDS };
};

export const isChangeConfirmed = (user: Pick<IUser, '_id' | 'sessionVersion'>, token: unknown): boolean => {
  if (typeof token !== 'string') return false;
  try {
    const claims = verifyChangeConfirmation(token);
    return claims.id === String(user._id) && (claims.sv ?? 0) === (user.sessionVersion ?? 0);
  } catch {
    return false;
  }
};
