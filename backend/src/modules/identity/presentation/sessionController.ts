import { Request, Response } from 'express';
import { User, IUser } from '../../users/models';
import { authLogger } from '../../../infrastructure/logging/logger';
import { setRefreshTokenCookie, clearRefreshTokenCookie, getRefreshTokenFromRequest } from './cookieUtils';

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
export const logout = async (req: Request, res: Response): Promise<void> => {
  res.json({ message: 'Logged out successfully' });
};

// @desc    Refresh access token
// @route   POST /api/auth/refresh-token
// @access  Public
export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  try {
    // Read refresh token from httpOnly cookie first, fall back to body
    const token = getRefreshTokenFromRequest(req);

    if (!token) {
      res.status(400).json({ message: 'Refresh token is required' });
      return;
    }

    const deviceInfo = {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip || req.socket.remoteAddress,
    };

    const { refreshAccessToken } = await import('../application/refreshTokenService');
    const result = await refreshAccessToken(token, deviceInfo);

    if (!result.success) {
      clearRefreshTokenCookie(res);
      res.status(401).json({ message: result.error || 'Invalid refresh token' });
      return;
    }

    // Set new refresh token as httpOnly cookie
    if (result.refreshToken) {
      setRefreshTokenCookie(res, result.refreshToken);
    }

    res.json({
      accessToken: result.accessToken,
      // refreshToken is set as httpOnly cookie only - never exposed in response body
    });
  } catch (error: any) {
    authLogger.error('Refresh token error:', error);
    res.status(500).json({ message: 'Error refreshing token' });
  }
};

// @desc    Logout user (revoke refresh token)
// @route   POST /api/auth/logout
// @access  Private
export const enhancedLogout = async (req: Request, res: Response): Promise<void> => {
  try {
    // Read refresh token from httpOnly cookie first, fall back to body
    const token = getRefreshTokenFromRequest(req);

    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const userId = String((req.user as IUser)._id);

    if (token) {
      // Revoke specific refresh token
      const { revokeRefreshToken } = await import('../application/refreshTokenService');
      await revokeRefreshToken(userId, token);
    }

    // Clear the httpOnly refresh token cookie
    clearRefreshTokenCookie(res);

    res.json({ message: 'Logged out successfully' });
  } catch (error: any) {
    authLogger.error('Logout error:', error);
    res.status(500).json({ message: 'Error logging out' });
  }
};

// @desc    Logout from all devices
// @route   POST /api/auth/logout-all
// @access  Private
export const logoutAllDevices = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const userId = String((req.user as IUser)._id);

    const { revokeAllRefreshTokens } = await import('../application/refreshTokenService');
    await revokeAllRefreshTokens(userId);

    // Clear the httpOnly refresh token cookie
    clearRefreshTokenCookie(res);

    res.json({ message: 'Logged out from all devices successfully' });
  } catch (error: any) {
    authLogger.error('Logout all devices error:', error);
    res.status(500).json({ message: 'Error logging out' });
  }
};

// @desc    Get active sessions
// @route   GET /api/auth/sessions
// @access  Private
export const getActiveSessions = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const userId = String((req.user as IUser)._id);

    const { getActiveSessions: getSessions } = await import('../application/refreshTokenService');
    const sessions = await getSessions(userId);

    res.json({ sessions });
  } catch (error: any) {
    authLogger.error('Fetch sessions error:', error);
    res.status(500).json({ message: 'Error fetching sessions' });
  }
};

// @desc    Get login history
// @route   GET /api/auth/login-history
// @access  Private
export const getLoginHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const user = await User.findById((req.user as IUser)._id).select('loginHistory');

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Return login history sorted by most recent first
    const history = user.loginHistory || [];
    const sortedHistory = history.sort((a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    // SECURITY: Mask IP addresses - show only first segments for user identification
    // e.g. "192.168.1.42" -> "192.168.***"
    const maskIP = (ip?: string): string => {
      if (!ip) return 'unknown';
      const parts = ip.replace('::ffff:', '').split('.');
      if (parts.length === 4) return `${parts[0]}.${parts[1]}.***.***`;
      // IPv6: show first 2 groups
      const v6parts = ip.split(':');
      if (v6parts.length > 2) return `${v6parts[0]}:${v6parts[1]}:***`;
      return '***';
    };

    const sanitizedHistory = sortedHistory.map((entry: any) => ({
      timestamp: entry.timestamp,
      success: entry.success,
      ipAddress: maskIP(entry.ipAddress),
      deviceInfo: entry.deviceInfo,
      failureReason: entry.failureReason,
    }));

    res.json({
      loginHistory: sanitizedHistory,
      total: sanitizedHistory.length,
    });
  } catch (error: any) {
    authLogger.error('Fetch login history error:', error);
    res.status(500).json({ message: 'Error fetching login history' });
  }
};
