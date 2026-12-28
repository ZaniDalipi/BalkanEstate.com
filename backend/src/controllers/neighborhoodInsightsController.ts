import { Request, Response } from 'express';
import {
  isAnswerLanguage,
  isClaudeConfigured,
  isCoordinates,
  placeText,
  sendClaudeError,
  writeNeighbourhoodInsights,
} from '../modules/ai';
import User from '../models/User';
import { apiLogger } from '../utils/logger';
import { readQuota, withMonthlyQuota } from '../utils/monthlyQuota';
import { FREE_TIER_LIMITS } from '../config/subscriptionConstants';
import { resolvePlanLimit } from '../utils/planLimits';

/**
 * Get neighborhood insights for a property location
 * Requires authentication and enforces usage limits
 */
export const getNeighborhoodInsights = async (req: Request, res: Response) => {
  try {
    const { lat, lng, language } = req.body;
    const address = placeText(req.body.address);
    const city = placeText(req.body.city);
    const country = placeText(req.body.country);

    // Check if AI service is available
    if (!isClaudeConfigured()) {
      return res.status(503).json({
        message: 'AI service is temporarily unavailable. Please try again later.',
      });
    }

    // Validate required fields
    if (!lat || !lng || !address || !city || !country) {
      return res.status(400).json({
        message: 'Missing required fields: lat, lng, address, city, country',
      });
    }

    // Default to English if no language specified
    const responseLanguage = language || 'English';
    if (!isAnswerLanguage(responseLanguage)) {
      return res.status(400).json({
        message: 'This language is not supported',
      });
    }

    // Validate coordinates
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      return res.status(400).json({
        message: 'Latitude and longitude must be numbers',
      });
    }

    if (!isCoordinates(lat, lng)) {
      return res.status(400).json({
        message: 'Invalid coordinates',
      });
    }

    // Get current user ID from JWT
    const currentUserId = (req.user as any)?._id;
    if (!currentUserId) {
      return res.status(401).json({
        message: 'Authentication required to access neighborhood insights',
      });
    }

    // Fetch full user document from database
    const user = await User.findById(currentUserId);
    if (!user) {
      return res.status(401).json({
        message: 'User not found',
      });
    }

    // Determine usage limit based on subscription plan from DB
    const monthlyLimit = await resolvePlanLimit(user, 'AI_INSIGHTS');
    const isSubscribed = monthlyLimit === -1 || monthlyLimit > FREE_TIER_LIMITS.AI_INSIGHTS;

    try {
      const report = await withMonthlyQuota(
        { userId: String(user._id), field: 'neighborhoodInsights', limit: monthlyLimit },
        () => writeNeighbourhoodInsights({ lat, lng, address, city, country }, responseLanguage, String(user._id))
      );

      if (report.ok === false) {
        return res.status(429).json({
          message: `You have reached your monthly limit of ${monthlyLimit} neighborhood insights. ${isSubscribed ? 'Your limit will reset next month.' : 'Upgrade to a premium plan for more insights.'}`,
          limit: monthlyLimit,
          used: report.used,
          resetDate: report.resetDate,
          isSubscribed,
        });
      }

      return res.status(200).json({
        insights: report.value,
        usage: {
          used: report.used,
          limit: monthlyLimit,
          resetDate: report.resetDate,
          remaining: monthlyLimit === -1 ? -1 : monthlyLimit - report.used,
        },
      });
    } catch (error) {
      apiLogger.error('Error getting neighborhood insights:', error);
      return sendClaudeError(res, error, 'Failed to generate neighborhood insights. Please try again later.');
    }
  } catch (error) {
    apiLogger.error('Error in getNeighborhoodInsights controller:', error);
    return res.status(500).json({
      message: 'An error occurred while processing your request',
    });
  }
};

/**
 * Get current usage statistics for the user
 */
export const getUsageStats = async (req: Request, res: Response) => {
  try {
    // Get current user ID from JWT
    const currentUserId = (req.user as any)?._id;
    if (!currentUserId) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    // Fetch full user document from database
    const user = await User.findById(currentUserId);
    if (!user) {
      return res.status(401).json({
        message: 'User not found',
      });
    }

    const { used, resetDate } = readQuota(user, 'neighborhoodInsights');
    const monthlyLimit = await resolvePlanLimit(user, 'AI_INSIGHTS');
    const isSubscribed = monthlyLimit === -1 || monthlyLimit > FREE_TIER_LIMITS.AI_INSIGHTS;

    return res.status(200).json({
      used,
      limit: monthlyLimit,
      resetDate,
      remaining: monthlyLimit === -1 ? -1 : Math.max(0, monthlyLimit - used),
      isSubscribed,
    });
  } catch (error) {
    apiLogger.error('Error in getUsageStats controller:', error);
    return res.status(500).json({
      message: 'An error occurred while fetching usage statistics',
    });
  }
};
