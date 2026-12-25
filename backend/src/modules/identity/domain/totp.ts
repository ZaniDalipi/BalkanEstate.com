import crypto from 'crypto';

/** Six-digit codes of authenticator apps: RFC 6238 with the settings every app knows (SHA-1, 30 seconds). */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const STEP_MS = 30_000;
/** The step before and after count too: phones run a little early or late, and typing takes time. */
const TOLERANCE = 1;

export const toBase32 = (bytes: Uint8Array): string => {
  let bits = '';
  for (const byte of bytes) bits += byte.toString(2).padStart(8, '0');
  return (bits.match(/.{1,5}/g) ?? []).map((five) => ALPHABET[parseInt(five.padEnd(5, '0'), 2)]).join('');
};

const fromBase32 = (text: string): Buffer => {
  const bits = [...text].map((letter) => ALPHABET.indexOf(letter).toString(2).padStart(5, '0')).join('');
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((eight) => parseInt(eight, 2)));
};

/** 160 random bits, the length the standard recommends. */
export const createTotpSecret = (): string => toBase32(crypto.randomBytes(20));

export const stepAt = (time: number): number => Math.floor(time / STEP_MS);

export const codeForStep = (secret: string, step: number): string => {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = crypto.createHmac('sha1', fromBase32(secret)).update(counter).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
};

/** Which step a code belongs to, or null. The caller remembers the step, so that a code counts once. */
export const matchingStep = (secret: string, code: string, now: number): number | null => {
  if (!/^\d{6}$/.test(code)) return null;
  const current = stepAt(now);
  let found: number | null = null;
  for (let step = current - TOLERANCE; step <= current + TOLERANCE; step += 1) {
    if (crypto.timingSafeEqual(Buffer.from(codeForStep(secret, step)), Buffer.from(code))) found = step;
  }
  return found;
};

/** What the QR code holds. */
export const otpauthUrl = (secret: string, account: string, issuer = 'BalkanEstateAI'): string =>
  `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?${new URLSearchParams({ secret, issuer, algorithm: 'SHA1', digits: '6', period: '30' })}`;
