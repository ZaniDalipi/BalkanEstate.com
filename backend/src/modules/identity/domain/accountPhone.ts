import { AppError } from '../../../shared/http';
import { bad, good, type Reader } from '../../../shared/validation';
import { phoneLengthProblem } from './phoneLengths';

/** With country code and as many digits as numbers of that country have. Answers with the number as it is saved, such as "+38344123456". */
export const internationalPhone: Reader<string> = (raw) => {
  const value = typeof raw === 'string' ? raw.replace(/[\s\-().]/g, '') : '';
  if (!/^\+\d{5,16}$/.test(value)) return bad('must include a country code, for example +383 44 123 456');
  const problem = phoneLengthProblem(value);
  return problem ? bad(problem) : good(value);
};

const isEmpty = (raw: unknown): boolean => raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '');

/** What is wrong with a number sent with a form, or null. One that was not given, or stays as it was saved long ago, passes. */
export const phoneProblem = (sent: unknown, current?: string): string | null => {
  if (isEmpty(sent) || sent === current) return null;
  const read = internationalPhone(sent);
  return read.ok === false ? `Phone number ${read.reason}` : null;
};

/** Buyers can leave their number out. People who sell or work as an agent are called by clients. */
export const needsPhone = (role: string | undefined): boolean => role === 'agent' || role === 'private_seller';

interface PhoneChange { role: string | undefined; sent?: unknown; current?: string }

/**
 * The number an account has after a change. Nothing sent keeps the one it has, an empty text takes it away.
 * Refuses a wrong number, and an agent or seller without one.
 */
export const phoneAfter = ({ role, sent, current }: PhoneChange): string | undefined => {
  const problem = phoneProblem(sent, current);
  if (problem) throw AppError.badRequest('INVALID_PHONE', problem, 'phone');
  const read = internationalPhone(sent);
  const phone = sent === undefined || sent === null || sent === current ? current : read.ok ? read.value : undefined;
  if (!phone && needsPhone(role)) throw AppError.badRequest('PHONE_REQUIRED', 'Agents and sellers need a phone number', 'phone');
  return phone || undefined;
};
