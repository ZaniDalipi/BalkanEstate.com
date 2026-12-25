import jwt, { JsonWebTokenError, type JwtPayload, type SignOptions } from 'jsonwebtoken';
import crypto from 'crypto';
import { REFRESH_TOKEN_EXPIRES_IN } from '../config/authConstants';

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

export interface TokenClaims extends JwtPayload { id: string; type?: string; sv?: number; mfa?: boolean; family?: string; fingerprint?: string }

const verify = (token: string, secret: string): TokenClaims => {
  const decoded = jwt.verify(token, secret, { algorithms: JWT_ALGORITHMS });
  if (typeof decoded !== 'object' || typeof decoded.id !== 'string') throw new JsonWebTokenError('Invalid token');
  return decoded as TokenClaims;
};

// Access token: Medium-lived (1 hour) - extended for better UX while maintaining security
// `sessionVersion` ties it to the account's current sessions: see endAllSessions.
// `secondStep` says that the sign-in had one; admin accounts are refused without it.
export const generateAccessToken = (userId: string, sessionVersion = 0, secondStep = false): string => {
  const secret: string = getJwtSecret();
  const expiresIn = process.env.ACCESS_TOKEN_EXPIRES_IN || '1h';
  return jwt.sign({ id: userId, type: 'access', sv: sessionVersion, ...(secondStep ? { mfa: true } : {}) }, secret, { expiresIn } as SignOptions);
};

// Refresh token: Long-lived (7 days)
// `family` is the sign-in it descends from through rotation.
export const generateRefreshToken = (userId: string, family?: string, secondStep = false): string => {
  const secret: string = getJwtRefreshSecret();
  const expiresIn = REFRESH_TOKEN_EXPIRES_IN;

  // Generate a unique token identifier to allow revocation
  const tokenId = crypto.randomBytes(32).toString('hex');

  return jwt.sign(
    { id: userId, type: 'refresh', tokenId, ...(family ? { family } : {}), ...(secondStep ? { mfa: true } : {}) },
    secret,
    { expiresIn } as SignOptions
  );
};

/** What an admin holds between the first and the second step of signing in. No other place accepts its type. */
export const generateSecondStepTicket = (userId: string, sessionVersion = 0): string =>
  jwt.sign({ id: userId, type: 'second_step', sv: sessionVersion }, getJwtSecret(), { expiresIn: '10m' });

export const verifySecondStepTicket = (token: string): TokenClaims => {
  const decoded = verify(token, getJwtSecret());
  if (decoded.type !== 'second_step') throw new JsonWebTokenError('Invalid token type');
  return decoded;
};

/** One change of an admin that saves in several steps fits in; a second change a while later asks again. */
export const CHANGE_CONFIRMATION_SECONDS = 60;

/** What an admin holds after proving again who they are, right before a change. */
export const generateChangeConfirmation = (userId: string, sessionVersion = 0): string =>
  jwt.sign({ id: userId, type: 'change_confirmation', sv: sessionVersion }, getJwtSecret(), { expiresIn: CHANGE_CONFIRMATION_SECONDS });

export const verifyChangeConfirmation = (token: string): TokenClaims => {
  const decoded = verify(token, getJwtSecret());
  if (decoded.type !== 'change_confirmation') throw new JsonWebTokenError('Invalid token type');
  return decoded;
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

export const REFRESH_TOKEN_REFUSED = 'Refresh tokens cannot be used as access tokens';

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
