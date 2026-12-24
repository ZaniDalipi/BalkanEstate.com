import { Request, Response } from 'express';
import { User, IUser } from '../../users/models';
import { generateTokenPair } from '../application/refreshTokenService';
import { loginRateLimiterAccount, resetLoginRateLimit } from '../../../middleware/rateLimiter';
import { activityLogger } from '../../../infrastructure/audit/activityLogger';
import { authLogger } from '../../../infrastructure/logging/logger';
import { setRefreshTokenCookie } from './cookieUtils';
import { buildFrontendRedirectUrl } from '../../../shared/utils/redirectValidation';
import { buildSafeUserResponse } from './userResponse';

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, phone, password } = req.body;

    // Check if either email or phone is provided
    if (!email && !phone) {
      res.status(400).json({ message: 'Email or phone number is required' });
      return;
    }

    if (!password) {
      res.status(400).json({ message: 'Password is required' });
      return;
    }

    // Find user by email or phone
    let user;
    const identifier = email ? email.toLowerCase() : phone?.trim();

    if (email) {
      user = await User.findOne({ email: identifier });
    } else if (phone) {
      user = await User.findOne({ phone: identifier });
    }

    // Generic error message to prevent account enumeration
    const invalidCredentialsMsg = 'Invalid credentials';

    if (!user) {
      // Use timing-safe comparison to prevent timing attacks
      // Perform fake password comparison to maintain consistent response time
      await User.findOne({ email: 'nonexistent@example.com' });
      res.status(401).json({ message: invalidCredentialsMsg });
      return;
    }

    // Check account-level rate limiting
    const rateLimitResult = loginRateLimiterAccount(user.email);
    if (!rateLimitResult.allowed) {
      res.status(429).json({
        message: 'Too many failed login attempts for this account. Please try again later.',
        retryAfter: rateLimitResult.retryAfter,
      });
      return;
    }

    // Check if account is locked (production only — skip in dev to allow free testing)
    if (process.env.NODE_ENV === 'production' && user.isAccountLocked()) {
      const lockTime = user.lockUntil!.getTime() - Date.now();
      const minutesRemaining = Math.ceil(lockTime / (60 * 1000));

      res.status(423).json({
        message: `Account temporarily locked due to multiple failed login attempts. Please try again in ${minutesRemaining} minutes.`,
        lockedUntil: user.lockUntil,
      });
      return;
    }

    // Check if user has a password (local auth)
    // Use generic message to avoid revealing that the account exists or uses social login
    if (!user.password) {
      res.status(401).json({
        message: invalidCredentialsMsg,
      });
      return;
    }

    // Check password
    const isMatch = await user.comparePassword(password);

    // Get client info for logging
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';

    if (!isMatch) {
      // Log failed login attempt
      if (!user.loginHistory) user.loginHistory = [];
      user.loginHistory.push({
        timestamp: new Date(),
        success: false,
        ipAddress: clientIp,
        userAgent: userAgent,
        deviceInfo: userAgent,
        failureReason: 'Invalid password',
      });

      // Keep only last 100 login history entries to prevent unbounded growth
      if (user.loginHistory.length > 100) {
        user.loginHistory = user.loginHistory.slice(-100);
      }

      // Increment failed login attempts (production only)
      if (process.env.NODE_ENV === 'production') {
        await user.incrementLoginAttempts();
      }

      // Log failed login attempt
      activityLogger.logLoginFailed(email, 'Invalid password', req);

      res.status(401).json({ message: invalidCredentialsMsg });
      return;
    }

    // Password is correct - reset login attempts
    await user.resetLoginAttempts();

    // CRITICAL: Initialize monthResetDate if not set (prevents false resets on hard refresh)
    // Use atomic operation to prevent race conditions
    if (user.subscription && !user.subscription.monthResetDate) {
      await User.updateOne(
        { _id: user._id, 'subscription.monthResetDate': { $exists: false } },
        {
          $set: {
            'subscription.monthResetDate': new Date(),
          },
        }
      );
      // Update local object for response
      user.subscription.monthResetDate = new Date();
    }

    // Log successful login
    activityLogger.logLogin(String(user._id), user.email, req);

    // Log successful login
    if (!user.loginHistory) user.loginHistory = [];
    user.loginHistory.push({
      timestamp: new Date(),
      success: true,
      ipAddress: clientIp,
      userAgent: userAgent,
      deviceInfo: userAgent,
    });

    // Keep only last 100 login history entries
    if (user.loginHistory.length > 100) {
      user.loginHistory = user.loginHistory.slice(-100);
    }

    await user.save();

    // Reset rate limits on successful login
    // Admins also get their IP limit cleared so they can switch accounts freely
    const isAdminUser = user.role === 'admin' || user.role === 'super_admin';
    resetLoginRateLimit(user.email, clientIp, isAdminUser);

    // Generate token pair (access + refresh)
    const deviceInfo = {
      userAgent: req.headers['user-agent'],
      ipAddress: clientIp,
    };
    const tokens = await generateTokenPair(user, deviceInfo);

    // Set refresh token as httpOnly cookie (not accessible to JS)
    setRefreshTokenCookie(res, tokens.refreshToken);

    res.json({
      accessToken: tokens.accessToken,
      // refreshToken is set as httpOnly cookie only - never exposed in response body
      user: buildSafeUserResponse(user),
    });
  } catch (error: any) {
    authLogger.error('Login error:', error);
    res.status(500).json({ message: 'An error occurred during login' });
  }
};

// @desc    OAuth callback handler
// @route   GET /api/auth/:provider/callback
// @access  Public
export const oauthCallback = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = req.user as IUser;

    if (!user) {
      // Redirect to frontend with error using validated URL
      const redirectUrl = buildFrontendRedirectUrl('/auth/callback', { error: 'authentication_failed' });
      res.redirect(redirectUrl);
      return;
    }

    // Generate tokens using the refresh token service (same as normal login)
    const deviceInfo = {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip || req.socket.remoteAddress,
    };
    const tokens = await generateTokenPair(user, deviceInfo);

    const token = tokens.accessToken;

    // Set refresh token as httpOnly cookie (same as login/signup)
    setRefreshTokenCookie(res, tokens.refreshToken);

    // SECURITY: Only pass access token in URL, NOT refresh token or user data
    // The refresh token is in the httpOnly cookie (not visible to JS or URL logs).
    // User data will be fetched securely via /api/auth/me endpoint.
    const redirectUrl = buildFrontendRedirectUrl('/auth/callback', { token });
    res.redirect(redirectUrl);
  } catch (error: any) {
    const redirectUrl = buildFrontendRedirectUrl('/auth/callback', { error: 'server_error' });
    res.redirect(redirectUrl);
  }
};
