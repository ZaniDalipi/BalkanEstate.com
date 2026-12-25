import crypto from 'crypto';

/** A code for a mailed link: 256 random bits go out, only their hash is stored. */
export const createOneTimeToken = (): { token: string; hash: string } => {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, hash: hashOneTimeToken(token) };
};

export const hashOneTimeToken = (token: string): string => crypto.createHash('sha256').update(token).digest('hex');

export const isOneTimeToken = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
