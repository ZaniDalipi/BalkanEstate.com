import crypto from 'crypto';
import type { IUser } from '../../users/models';
import { sendEmailVerification, sendWelcomeEmail as sendWelcomeEmailService } from '../../notifications';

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
 * Generate and send email verification token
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

  await sendEmailVerification({
    email: user.email,
    userName: user.name,
    verificationUrl,
  });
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
