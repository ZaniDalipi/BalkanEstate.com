import crypto from 'crypto';

/** One-time codes for the day the phone is lost: "K7QM-2XHD-9TRW", 60 random bits each. Only hashes are stored. */

export const RECOVERY_CODE_COUNT = 10;
/** 32 signs without the ones people mix up (0/O, 1/I). */
const SIGNS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const LENGTH = 12;

const createOne = (): string =>
  [...crypto.randomBytes(LENGTH)].map((byte) => SIGNS[byte % SIGNS.length]).join('').replace(/(.{4})(?=.)/g, '$1-');

export const createRecoveryCodes = (): string[] => Array.from({ length: RECOVERY_CODE_COUNT }, createOne);

/** What was typed, without dashes and spaces; null when it cannot be a recovery code. */
export const readRecoveryCode = (typed: string): string | null => {
  const code = typed.toUpperCase().replace(/[\s-]/g, '');
  return code.length === LENGTH && [...code].every((sign) => SIGNS.includes(sign)) ? code : null;
};

/** Tied to the account, so the same hash means nothing for another one. */
export const hashRecoveryCode = (userId: string, code: string): string =>
  crypto.createHash('sha256').update(`${userId}\0${readRecoveryCode(code) ?? ''}`).digest('hex');
