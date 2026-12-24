import { Request, Response } from 'express';
import { User, IUser } from '../../users/models';
import { sendVerificationEmail } from '../application/emailVerificationService';
import { generateTokenPair } from '../application/refreshTokenService';
import { authLogger } from '../../../infrastructure/logging/logger';
import { setRefreshTokenCookie, clearRefreshTokenCookie } from './cookieUtils';
import { buildSafeUserResponse } from './userResponse';

// @desc    Verify email with token
// @route   POST /api/auth/verify-email
// @access  Public
export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token } = req.body;

    if (!token) {
      res.status(400).json({ success: false, message: 'Verification token is required' });
      return;
    }

    const { verifyEmailToken, sendWelcomeEmail } = await import('../application/emailVerificationService');
    const result = await verifyEmailToken(token);

    if (!result.success) {
      res.status(400).json({ success: false, message: result.message });
      return;
    }

    // Send welcome email
    if (result.user) {
      try {
        await sendWelcomeEmail(result.user);
      } catch (emailError) {
        // Don't block verification if email fails
      }
    }

    // Generate tokens so user is automatically logged in after verification
    let accessToken: string | undefined;
    if (result.user) {
      try {
        const deviceInfo = {
          userAgent: req.headers['user-agent'],
          ipAddress: req.ip || req.socket.remoteAddress,
        };
        const tokens = await generateTokenPair(result.user, deviceInfo);
        accessToken = tokens.accessToken;
        setRefreshTokenCookie(res, tokens.refreshToken);
      } catch {
        // Don't block verification if token generation fails
      }
    }

    res.json({
      success: true,
      message: result.message,
      accessToken,
      user: result.user ? {
        ...buildSafeUserResponse(result.user),
      } : undefined,
    });
  } catch (error: any) {
    authLogger.error('Verify email error:', error);
    res.status(500).json({ success: false, message: 'Error verifying email' });
  }
};

// @desc    Resend verification email
// @route   POST /api/auth/resend-verification
// @access  Public
export const resendVerificationEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({ message: 'Email is required' });
      return;
    }

    const { resendVerificationEmail: resendEmail } = await import('../application/emailVerificationService');
    const result = await resendEmail(email);

    // Always return success to prevent account enumeration
    res.json({ message: result.message });
  } catch (error: any) {
    authLogger.error('Resend verification email error:', error);
    res.status(500).json({ message: 'Error resending verification email' });
  }
};

// @desc    Change user email (requires re-verification)
// @route   POST /api/auth/change-email
// @access  Private
export const changeEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { newEmail } = req.body;

    if (!newEmail || typeof newEmail !== 'string') {
      res.status(400).json({ message: 'New email is required' });
      return;
    }

    const trimmedEmail = newEmail.trim().toLowerCase();

    // Basic email validation
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    if (!emailRegex.test(trimmedEmail)) {
      res.status(400).json({ message: 'Invalid email format' });
      return;
    }

    const currentUser = req.user as IUser;
    const user = await User.findById(String(currentUser._id));

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Check if new email is the same as current
    if (user.email === trimmedEmail) {
      res.status(400).json({ message: 'New email is the same as your current email' });
      return;
    }

    // Check if email is already taken by another user
    const existingUser = await User.findOne({ email: trimmedEmail });
    if (existingUser) {
      res.status(409).json({ message: 'This email is already in use by another account' });
      return;
    }

    // Update email and mark as unverified
    user.email = trimmedEmail;
    user.isEmailVerified = false;
    await user.save();

    // Send verification email to the new address
    await sendVerificationEmail(user);

    // Clear refresh token cookie to force logout
    clearRefreshTokenCookie(res);

    // Invalidate all refresh tokens for this user
    await User.findByIdAndUpdate(user._id, {
      $set: { refreshTokens: [] },
    });

    res.json({
      message: 'Email changed successfully. Please verify your new email address to continue.',
      requiresVerification: true,
    });
  } catch (error: any) {
    authLogger.error('Change email error:', error);
    res.status(500).json({ message: 'Failed to change email' });
  }
};
