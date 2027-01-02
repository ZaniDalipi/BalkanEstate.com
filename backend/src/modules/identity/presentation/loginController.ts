import { Request, Response } from 'express';
import { User, IUser } from '../../users/models';
import { resetLoginRateLimit } from '../../../middleware/rateLimiter';
import { activityLogger } from '../../../infrastructure/audit/activityLogger';
import { authLogger } from '../../../infrastructure/logging/logger';
import { setRefreshTokenCookie } from './cookieUtils';
import { buildFrontendRedirectUrl } from '../../../shared/utils/redirectValidation';
import { email as emailField } from '../../../shared/validation';
import { signedInUser } from './signedInUser';
import { deviceOf, startSession } from '../application/sessions';
import { checkSignIn } from '../application/credentials';
import { answerAppError } from '../../../shared/http/coded';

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

    // An operator or a list is not an address
    const byEmail = email ? emailField()(email) : null;
    const identifier = byEmail?.ok ? byEmail.value : (typeof phone === 'string' ? phone.trim().slice(0, 40) : '');
    const user = identifier
      ? await User.findOne(byEmail?.ok ? { email: identifier } : { phone: identifier })
      : null;

    // Unknown account, wrong password and an account without a password look the same
    const isMatch = await checkSignIn(user, identifier || String(email ?? '').slice(0, 254), password, req);

    // Get client info for logging
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';

    if (!user || !isMatch) {
      if (!user) {
        activityLogger.logLoginFailed(identifier, 'Unknown account', req);
        res.status(401).json({ message: 'Invalid credentials' });
        return;
      }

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

      await user.save();

      // Log failed login attempt
      activityLogger.logLoginFailed(user.email, 'Invalid password', req);

      res.status(401).json({ message: 'Invalid credentials' });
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
    const tokens = await startSession(user, deviceOf(req));

    // Set refresh token as httpOnly cookie (not accessible to JS)
    setRefreshTokenCookie(res, tokens.refreshToken);

    res.json({
      accessToken: tokens.accessToken,
      // refreshToken is set as httpOnly cookie only - never exposed in response body
      user: signedInUser(user),
    });
  } catch (error: any) {
    if (answerAppError(error, res)) return;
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
    const tokens = await startSession(user, deviceOf(req));

    const token = tokens.accessToken;

    // Set refresh token as httpOnly cookie (same as login/signup)
    setRefreshTokenCookie(res, tokens.refreshToken);

    // SECURITY: Only pass access token, NOT refresh token or user data, and pass it
    // behind the '#', which stays in the browser (no server log, no Referer).
    // The refresh token is in the httpOnly cookie (not visible to JS or URL logs).
    // User data will be fetched securely via /api/auth/me endpoint.
    const redirectUrl = buildFrontendRedirectUrl('/auth/callback', undefined, { token });
    res.redirect(redirectUrl);
  } catch (error: any) {
    const redirectUrl = buildFrontendRedirectUrl('/auth/callback', { error: 'server_error' });
    res.redirect(redirectUrl);
  }
};
