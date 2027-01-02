import { REFRESH_TOKEN_REFUSED } from '../../../shared/authentication/tokenErrors';
import jwt, { JsonWebTokenError, type JwtPayload, type SignOptions } from 'jsonwebtoken';
import crypto from 'crypto';
import { REFRESH_TOKEN_EXPIRES_IN } from '../domain/authConstants';

// Get JWT secret - MUST be set in environment variables
const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('CRITICAL: JWT_SECRET environment variable is not set. Application cannot start without it.');
  }
  return secret;
};

// Get JWT refresh secret - falls back to JWT_SECRET if not set separately
const getJwtRefreshSecret = (): string => {
  const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('CRITICAL: JWT_SECRET or JWT_REFRESH_SECRET environment variable is not set. Application cannot start without it.');
  }
  return secret;
};

/** The only algorithm we sign with, and so the only one we accept. */
export const JWT_ALGORITHMS: jwt.Algorithm[] = ['HS256'];

export interface TokenClaims extends JwtPayload { id: string; type?: string; sv?: number; family?: string; fingerprint?: string }

const verify = (token: string, secret: string): TokenClaims => {
  const decoded = jwt.verify(token, secret, { algorithms: JWT_ALGORITHMS });
  if (typeof decoded !== 'object' || typeof decoded.id !== 'string') throw new JsonWebTokenError('Invalid token');
  return decoded as TokenClaims;
};

// Access token: Medium-lived (1 hour) - extended for better UX while maintaining security
// `sessionVersion` ties it to the account's current sessions: see endAllSessions.
export const generateAccessToken = (userId: string, sessionVersion = 0): string => {
  const secret: string = getJwtSecret();
  const expiresIn = process.env.ACCESS_TOKEN_EXPIRES_IN || '1h';
  return jwt.sign({ id: userId, type: 'access', sv: sessionVersion }, secret, { expiresIn } as SignOptions);
};

// Refresh token: Long-lived (7 days)
// `family` is the sign-in it descends from through rotation.
export const generateRefreshToken = (userId: string, family?: string): string => {
  const secret: string = getJwtRefreshSecret();
  const expiresIn = REFRESH_TOKEN_EXPIRES_IN;

  // Generate a unique token identifier to allow revocation
  const tokenId = crypto.randomBytes(32).toString('hex');

  return jwt.sign(
    { id: userId, type: 'refresh', tokenId, ...(family ? { family } : {}) },
    secret,
    { expiresIn } as SignOptions
  );
};

// Verify access token
export const verifyAccessToken = (token: string): TokenClaims => {
  const decoded = verify(token, getJwtSecret());

  if (decoded.type !== 'access') {
    throw new Error('Invalid token type');
  }

  return decoded;
};

// Verify refresh token
export const verifyRefreshToken = (token: string): TokenClaims => {
  const decoded = verify(token, getJwtRefreshSecret());

  if (decoded.type !== 'refresh') {
    throw new Error('Invalid token type');
  }

  return decoded;
};

// Legacy function for backward compatibility
export const generateToken = (userId: string): string => {
  return generateAccessToken(userId);
};

export { REFRESH_TOKEN_REFUSED };

/** An access token. Older ones carry no type and still count; a refresh token never does. */
export const verifyToken = (token: string): TokenClaims => {
  const decoded = verify(token, getJwtSecret());
  if (decoded.type === 'refresh') throw new JsonWebTokenError(REFRESH_TOKEN_REFUSED);
  if (decoded.type !== undefined && decoded.type !== 'access') throw new JsonWebTokenError('Invalid token type');
  return decoded;
};

// Decode token without verification (useful for expired token checks)
export const decodeToken = (token: string): any => {
  return jwt.decode(token);
};

// Calculate token expiration date
export const getTokenExpirationDate = (expiresIn: string): Date => {
  const now = Date.now();
  const match = expiresIn.match(/^(\d+)([smhd])$/);

  if (!match) {
    throw new Error('Invalid expiration format');
  }

  const value = parseInt(match[1], 10);
  const unit = match[2];

  let milliseconds = 0;
  switch (unit) {
    case 's':
      milliseconds = value * 1000;
      break;
    case 'm':
      milliseconds = value * 60 * 1000;
      break;
    case 'h':
      milliseconds = value * 60 * 60 * 1000;
      break;
    case 'd':
      milliseconds = value * 24 * 60 * 60 * 1000;
      break;
  }

  return new Date(now + milliseconds);
};
