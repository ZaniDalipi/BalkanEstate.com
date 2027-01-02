import Agency, { type IAgency } from '../infrastructure/models/Agency';
import { AppError } from '../../../shared/http/coded';
import { takeAttempt } from '../../../infrastructure/security/attempts';

const MAX_LENGTH = 40;

/** Codes are short enough to guess, so tries are counted per account. */
export const readInvitationCode = async (value: unknown, userId: unknown): Promise<string> => {
  const code = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!code || code.length > MAX_LENGTH) throw AppError.badRequest('INVALID_CODE', 'Invitation code is required');
  if (!(await takeAttempt('agency.code', String(userId)))) {
    throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many invitation codes tried. Please wait a few minutes and try again.');
  }
  return code;
};

export const agencyByInvitationCode = async (value: unknown, userId: unknown): Promise<IAgency | null> =>
  Agency.findOne({ invitationCode: await readInvitationCode(value, userId) });
