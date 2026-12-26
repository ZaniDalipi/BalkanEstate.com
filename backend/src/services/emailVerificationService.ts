import crypto from 'crypto';
import type { IUser } from '../models/User';
import { authLogger } from '../utils/logger';
import {
  sendEmailVerification,
  sendWelcomeEmail as sendWelcomeEmailService,
} from './emailService';

/**
 * Email Verification Service
 *
 * Security Design:
 * - Cryptographically secure random tokens
 * - Tokens are hashed before storage (prevents token stealing if DB compromised)
 * - Time-limited tokens (24 hours)
 * - Single-use tokens (deleted after verification)
 * - Rate limiting applied at endpoint level
 */

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const TOKEN_EXPIRY_HOURS = 24;

/**
 * Stores a new verification token and mails its link. Resolves once the token
 * is stored: whoever is signing up must not wait for the mail server.
 */
export const sendVerificationEmail = async (user: IUser): Promise<void> => {
  // Generate cryptographically secure random token
  const verificationToken = crypto.randomBytes(32).toString('hex');

  // Hash the token before storing (security best practice)
  const hashedToken = crypto
    .createHash('sha256')
    .update(verificationToken)
    .digest('hex');

  // Set token and expiration
  user.emailVerificationToken = hashedToken;
  user.emailVerificationExpires = new Date(
    Date.now() + TOKEN_EXPIRY_HOURS * 60 * 60 * 1000
  );

  await user.save();

  // Send email with unhashed token (user needs this)
  // Using the new sendEmailVerification method which uses noreply@ address
  const verificationUrl = `${FRONTEND_URL}/verify-email?token=${verificationToken}`;

  sendEmailVerification({
    email: user.email,
    userName: user.name,
    verificationUrl,
  }).catch((error: unknown) => authLogger.error('Sending a verification mail failed:', error));
};

/**
 * Send welcome email after verification (optional)
 * Uses support@ address since this is a welcome/promotional email
 */
export const sendWelcomeEmail = async (user: IUser): Promise<void> => {
  await sendWelcomeEmailService({
    email: user.email,
    userName: user.name,
  });
};
