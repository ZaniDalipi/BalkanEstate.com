import { X509Certificate } from 'crypto';
import * as jwt from 'jsonwebtoken';

/**
 * Checks a message signed by Apple: every certificate in it is valid now and
 * signed by the next one, the last one is Apple's own root (compared by
 * fingerprint, not by name), and the message is signed by the first one.
 */

/** SHA-256 of "Apple Root CA - G3" (apple.com/certificateauthority). Another root can be set in the environment. */
const APPLE_ROOT = '63343ABFB89A6A03EBB57E9B3F5FA7BE7C4F5C756F3017B3A8C488C3653E9179';
const CHAIN_LENGTH = 3;

const plain = (fingerprint: string): string => fingerprint.replace(/[^0-9a-f]/gi, '').toUpperCase();
const rootFingerprint = (): string => plain(process.env.APP_STORE_ROOT_FINGERPRINT || APPLE_ROOT);

const readChain = (signed: string): X509Certificate[] => {
  const header = JSON.parse(Buffer.from(signed.split('.')[0], 'base64url').toString()) as { alg?: string; x5c?: unknown };
  if (header.alg !== 'ES256' || !Array.isArray(header.x5c) || header.x5c.length !== CHAIN_LENGTH) throw new Error('unexpected header');
  return header.x5c.map((certificate) => new X509Certificate(Buffer.from(String(certificate), 'base64')));
};

export const verifyAppleJws = <T extends object>(signed: unknown, now = new Date()): T | null => {
  if (typeof signed !== 'string' || signed.length > 100_000 || signed.split('.').length !== 3) return null;
  try {
    const chain = readChain(signed);
    const root = chain[chain.length - 1];
    const valid = chain.every((certificate, i) => {
      const issuer = chain[i + 1] ?? certificate;
      return new Date(certificate.validFrom) <= now && new Date(certificate.validTo) >= now
        && certificate.checkIssued(issuer) && certificate.verify(issuer.publicKey) && (i === 0 || certificate.ca);
    });
    if (!valid || plain(root.fingerprint256) !== rootFingerprint()) return null;
    const payload = jwt.verify(signed, chain[0].publicKey, { algorithms: ['ES256'], clockTimestamp: Math.floor(now.getTime() / 1000) });
    return typeof payload === 'object' ? (payload as T) : null;
  } catch {
    return null;
  }
};
