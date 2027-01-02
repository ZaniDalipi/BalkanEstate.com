import { Request, Response } from 'express';
import { writeNeighbourhoodInsights } from '../application/neighbourhoodInsights';
import { isAnswerLanguage, isCoordinates, placeText } from '../domain/requestText';
import { isClaudeConfigured } from '../infrastructure/claudeClient';
import { sendClaudeError } from './sendClaudeError';
import { User, type IUser } from '../../users/models';
import { readQuota, withMonthlyQuota } from '../../users';
import { Product } from '../../billing/models';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { FREE_TIER_LIMITS, PRO_TIER_LIMITS, ENTERPRISE_TIER_LIMITS, PRO_BUYER_LIMITS } from '../../billing';

// Usage limits
const FREE_USER_MONTHLY_LIMIT = FREE_TIER_LIMITS.AI_INSIGHTS; // Free users get 3 insights per month

/** The reports per month of the user's plan (-1 = unlimited). */
const insightsLimitFor = async (user: IUser, isSubscribed: boolean): Promise<number> => {
  let monthlyLimit = FREE_USER_MONTHLY_LIMIT;
  if (isSubscribed && user.subscriptionPlan) {
    const product = await Product.findOne({ productId: user.subscriptionPlan });
    const limit = product?.aiInsightsLimit ?? undefined;
    if (limit === -1) {
      monthlyLimit = -1; // unlimited
    } else if (typeof limit === 'number' && limit > 0) {
      monthlyLimit = limit;
    } else {
      // Product doesn't have aiInsightsLimit set - use plan-based defaults
      const plan = user.subscriptionPlan.toLowerCase();
      if (plan.includes('enterprise') || plan.includes('agency')) {
        monthlyLimit = ENTERPRISE_TIER_LIMITS.AI_INSIGHTS;
      } else if (plan.includes('buyer')) {
        monthlyLimit = PRO_BUYER_LIMITS.AI_INSIGHTS;
      } else if (plan.includes('yearly')) {
        monthlyLimit = PRO_TIER_LIMITS.YEARLY.AI_INSIGHTS;
      } else if (plan.includes('monthly')) {
        monthlyLimit = PRO_TIER_LIMITS.MONTHLY.AI_INSIGHTS;
      }
    }
  }
  return monthlyLimit;
};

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
    const isSubscribed = !!user.isSubscribed && user.hasActiveSubscription();
    const monthlyLimit = await insightsLimitFor(user, isSubscribed);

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
    const isSubscribed = !!user.isSubscribed && user.hasActiveSubscription();
    const monthlyLimit = await insightsLimitFor(user, isSubscribed);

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
