import { Request, Response } from 'express';
import { User, IUser } from '../../users/models';
import crypto from 'crypto';
import { validatePassword, passwordContainsUserInfo } from '../domain/passwordValidator';
import { generateTokenPair } from '../application/refreshTokenService';
import { authLogger } from '../../../infrastructure/logging/logger';
import { setRefreshTokenCookie } from './cookieUtils';

export const requestPasswordReset = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({ message: 'Email is required' });
      return;
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });

    // Always return same success message to prevent account enumeration
    const successMessage = 'If an account with that email exists, a password reset link has been sent.';

    if (!user) {
      // Don't reveal if user exists or not for security
      res.json({ message: successMessage });
      return;
    }

    // Check if user is a local auth user (has password)
    if (user.provider !== 'local' || !user.password) {
      // Don't reveal account type - return same message
      res.json({ message: successMessage });
      return;
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');

    // Hash token before saving to database
    const hashedToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    // Set token and expiration (1 hour)
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 1800000); // 30 minutes from now

    await user.save();

    // Send password reset email using the new method with noreply@ address
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;

    try {
      const { sendPasswordResetEmail } = await import('../../notifications');
      await sendPasswordResetEmail({
        email: user.email,
        userName: user.name,
        resetUrl,
      });
    } catch (emailError) {
      // Still return success message to prevent account enumeration
    }

    res.json({
      message: successMessage,
    });
  } catch (error: any) {
    authLogger.error('Forgot password error:', error);
    res.status(500).json({ message: 'Error processing request' });
  }
};

// @desc    Reset password with token
// @route   POST /api/auth/reset-password
// @access  Public
export const resetPassword = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      res.status(400).json({ message: 'Token and new password are required' });
      return;
    }

    // Hash the provided token to compare with stored hash
    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    // SECURITY: Atomically find AND claim the reset token to prevent race conditions.
    // Without this, two concurrent requests with the same token could both pass
    // the findOne check and reset the password.
    const user = await User.findOneAndUpdate(
      {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: { $gt: Date.now() },
      },
      {
        $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 },
      },
      { new: true }
    );

    if (!user) {
      res.status(400).json({ message: 'Invalid or expired reset token' });
      return;
    }

    // Validate password strength using production-grade validation
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      res.status(400).json({
        message: 'Password does not meet security requirements',
        errors: passwordValidation.errors,
      });
      return;
    }

    // Check if password contains user info (email, name)
    const userInfo = [user.email.split('@')[0], user.name];
    if (passwordContainsUserInfo(newPassword, userInfo)) {
      res.status(400).json({
        message: 'Password should not contain your email or name',
      });
      return;
    }

    // Set new password (will be hashed by pre-save hook)
    // Token was already cleared atomically above to prevent race conditions
    user.password = newPassword;

    await user.save();

    // SECURITY: Revoke all existing refresh tokens so old sessions can't
    // access the account after a password reset. This is critical because
    // the reset may have been triggered due to a compromised account.
    try {
      const { revokeAllRefreshTokens } = await import('../application/refreshTokenService');
      await revokeAllRefreshTokens(String(user._id));
    } catch {
      // Continue even if revocation fails — new tokens still work
    }

    // Generate new token pair (access + refresh)
    const deviceInfo = {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip || req.socket.remoteAddress,
    };
    const tokens = await generateTokenPair(user, deviceInfo);

    // Set refresh token as httpOnly cookie
    setRefreshTokenCookie(res, tokens.refreshToken);

    res.json({
      message: 'Password reset successful',
      accessToken: tokens.accessToken,
      // refreshToken is set as httpOnly cookie only - never exposed in response body
      user: {
        id: String(user._id),
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        avatarUrl: user.avatarUrl,
        city: user.city,
        country: user.country,
        agencyName: user.agencyName,
        agentId: user.agentId,
        licenseNumber: user.licenseNumber,
        isSubscribed: user.isSubscribed,
      },
    });
  } catch (error: any) {
    authLogger.error('Reset password error:', error);
    res.status(500).json({ message: 'Error resetting password' });
  }
};

// @desc    Verify current user's password (for sensitive admin actions)
// @route   POST /api/auth/verify-password
// @access  Private
export const verifyPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { password } = req.body;
    if (!password) {
      res.status(400).json({ message: 'Password is required' });
      return;
    }

    const user = await User.findById((req.user as IUser)._id);
    if (!user || !user.password) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({ message: 'Incorrect password' });
      return;
    }

    res.json({ verified: true });
  } catch (error: any) {
    authLogger.error('Verify password error:', error);
    res.status(500).json({ message: 'Password verification failed' });
  }
};

// @desc    Change password for logged-in user
// @route   POST /api/auth/change-password
// @access  Private
export const changePassword = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({ message: 'Current password and new password are required' });
      return;
    }

    const user = await User.findById((req.user as IUser)._id);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Check if user has a password to change
    if (!user.password) {
      res.status(400).json({
        message: 'You don\'t have a password set. Use the set password option first.'
      });
      return;
    }

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      res.status(401).json({ message: 'Current password is incorrect' });
      return;
    }

    // Check if new password is same as current
    const isSameAsCurrent = await user.comparePassword(newPassword);
    if (isSameAsCurrent) {
      res.status(400).json({
        message: 'New password must be different from current password'
      });
      return;
    }

    // Validate new password strength
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      res.status(400).json({
        message: 'Password does not meet security requirements',
        errors: passwordValidation.errors,
      });
      return;
    }

    // Check if password contains user info (email, name)
    const userInfo = [user.email.split('@')[0], user.name];
    if (passwordContainsUserInfo(newPassword, userInfo)) {
      res.status(400).json({
        message: 'Password should not contain your email or name',
      });
      return;
    }

    // Update password (will be hashed by pre-save hook)
    user.password = newPassword;
    await user.save();

    // Optionally, revoke all refresh tokens to force re-login on all devices
    // This is a security best practice when password changes
    try {
      const { revokeAllRefreshTokens } = await import('../application/refreshTokenService');
      await revokeAllRefreshTokens(String(user._id));
    } catch (error) {
      // Continue even if this fails
    }

    // Send confirmation email
    try {
      const emailService = await import('../../notifications');
      await emailService.sendEmail({
        to: user.email,
        subject: 'Password Changed Successfully - Balkan Estate',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background-color: #10b981; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
              .content { background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
              .footer { margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #6b7280; }
              .warning { background-color: #fef3c7; padding: 15px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #f59e0b; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>Password Changed Successfully</h1>
              </div>
              <div class="content">
                <p>Hi ${user.name},</p>
                <p>Your password for your Balkan Estate account has been changed successfully.</p>
                <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
                <div class="warning">
                  <p><strong>⚠️ Didn't make this change?</strong></p>
                  <p>If you didn't change your password, please contact our support team immediately at support@balkanestateai.com</p>
                </div>
                <p>For your security, you have been logged out of all devices. Please log in again with your new password.</p>
                <div class="footer">
                  <p>This is an automated message from Balkan Estate. Please do not reply to this email.</p>
                </div>
              </div>
            </div>
          </body>
          </html>
        `,
        text: `Hi ${user.name},\n\nYour password for your Balkan Estate account has been changed successfully on ${new Date().toLocaleString()}.\n\nIf you didn't make this change, please contact our support team immediately.\n\nFor your security, you have been logged out of all devices.`,
      });
    } catch (emailError) {
      // Don't block the response if email fails
    }

    res.json({
      message: 'Password changed successfully. You have been logged out of all devices for security.',
    });
  } catch (error: any) {
    authLogger.error('Change password error:', error);
    res.status(500).json({ message: 'Error changing password' });
  }
};

// @desc    Set password for social login users (who don't have a password yet)
// @route   POST /api/auth/set-password
// @access  Private
export const setPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { newPassword } = req.body;

    if (!newPassword) {
      res.status(400).json({ message: 'New password is required' });
      return;
    }

    const user = await User.findById((req.user as IUser)._id);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Only allow setting a password if user doesn't have one yet
    if (user.password) {
      res.status(400).json({
        message: 'You already have a password. Use change password instead.',
      });
      return;
    }

    // Validate new password strength
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
      res.status(400).json({
        message: 'Password does not meet security requirements',
        errors: passwordValidation.errors,
      });
      return;
    }

    // Check if password contains user info (email, name)
    const userInfo = [user.email.split('@')[0], user.name];
    if (passwordContainsUserInfo(newPassword, userInfo)) {
      res.status(400).json({
        message: 'Password should not contain your email or name',
      });
      return;
    }

    // Set the password (keep original provider — user remains a social account)
    user.password = newPassword;
    await user.save();

    res.json({
      message: 'Password set successfully. You can now log in with your email and password.',
    });
  } catch (error: any) {
    authLogger.error('Set password error:', error);
    res.status(500).json({ message: 'Error setting password' });
  }
};
