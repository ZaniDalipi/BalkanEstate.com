import { Request, Response } from 'express';
import { pagingOf } from '../utils/paging';
import Analytics, { AnalyticsEventType, AnalyticsCategory } from '../models/Analytics';
import SubscriptionEvent from '../models/SubscriptionEvent';
import User from '../models/User';
import Property from '../models/Property';
import Inquiry from '../models/Inquiry';
import { apiLogger } from '../utils/logger';

/**
 * Get activity log for admin dashboard
 */
export const getActivityLog = async (req: Request, res: Response) => {
  try {
    const {
      category,
      dateRange = 'week',
      eventType,
    } = req.query;

    // Calculate date range
    const now = new Date();
    let startDate: Date;

    switch (dateRange) {
      case 'today':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(0); // All time
    }

    // Build query
    const query: any = { timestamp: { $gte: startDate } };
    if (category && category !== 'all') {
      query.category = category;
    }
    if (eventType && eventType !== 'all') {
      query.eventType = eventType;
    }

    const { page: pageNum, limit: limitNum, skip } = pagingOf(req.query, 20);

    const [activities, total] = await Promise.all([
      Analytics.find(query)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('userId', 'name email role')
        .lean(),
      Analytics.countDocuments(query),
    ]);

    res.json({
      activities,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    apiLogger.error('Error fetching activity log:', error);
    res.status(500).json({ error: 'Failed to fetch activity log' });
  }
};

/**
 * Get dashboard analytics summary
 */
export const getDashboardAnalytics = async (req: Request, res: Response) => {
  try {
    const { dateRange = 'week' } = req.query;

    const now = new Date();
    let startDate: Date;
    let previousStartDate: Date;

    switch (dateRange) {
      case 'today':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        previousStartDate = new Date(startDate.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        previousStartDate = new Date(startDate.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        previousStartDate = new Date(startDate.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        previousStartDate = new Date(startDate.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    // Get current period stats
    const [
      subscriptionClicks,
      subscriptionCompletions,
      pageViews,
      newUsers,
      newProperties,
      newInquiries,
    ] = await Promise.all([
      Analytics.countDocuments({
        eventType: { $in: ['subscription_button_click', 'subscription_modal_opened'] },
        timestamp: { $gte: startDate },
      }),
      SubscriptionEvent.countDocuments({
        eventType: 'subscription_purchased',
        eventDate: { $gte: startDate },
      }),
      Analytics.countDocuments({
        eventType: 'page_view',
        timestamp: { $gte: startDate },
      }),
      User.countDocuments({
        createdAt: { $gte: startDate },
      }),
      Property.countDocuments({
        createdAt: { $gte: startDate },
      }),
      Inquiry.countDocuments({
        createdAt: { $gte: startDate },
      }),
    ]);

    // Get previous period stats for comparison
    const [
      prevSubscriptionClicks,
      prevSubscriptionCompletions,
      prevPageViews,
      prevNewUsers,
    ] = await Promise.all([
      Analytics.countDocuments({
        eventType: { $in: ['subscription_button_click', 'subscription_modal_opened'] },
        timestamp: { $gte: previousStartDate, $lt: startDate },
      }),
      SubscriptionEvent.countDocuments({
        eventType: 'subscription_purchased',
        eventDate: { $gte: previousStartDate, $lt: startDate },
      }),
      Analytics.countDocuments({
        eventType: 'page_view',
        timestamp: { $gte: previousStartDate, $lt: startDate },
      }),
      User.countDocuments({
        createdAt: { $gte: previousStartDate, $lt: startDate },
      }),
    ]);

    // Calculate conversion rate
    const conversionRate = subscriptionClicks > 0
      ? ((subscriptionCompletions / subscriptionClicks) * 100).toFixed(1)
      : 0;

    const prevConversionRate = prevSubscriptionClicks > 0
      ? ((prevSubscriptionCompletions / prevSubscriptionClicks) * 100).toFixed(1)
      : 0;

    // Calculate percentage changes
    const calcChange = (current: number, previous: number) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return ((current - previous) / previous * 100).toFixed(1);
    };

    res.json({
      summary: {
        subscriptionClicks: {
          value: subscriptionClicks,
          change: calcChange(subscriptionClicks, prevSubscriptionClicks),
        },
        subscriptionCompletions: {
          value: subscriptionCompletions,
          change: calcChange(subscriptionCompletions, prevSubscriptionCompletions),
        },
        conversionRate: {
          value: conversionRate,
          change: (Number(conversionRate) - Number(prevConversionRate)).toFixed(1),
        },
        pageViews: {
          value: pageViews,
          change: calcChange(pageViews, prevPageViews),
        },
        newUsers: {
          value: newUsers,
          change: calcChange(newUsers, prevNewUsers),
        },
        newProperties,
        newInquiries,
      },
      dateRange,
    });
  } catch (error) {
    apiLogger.error('Error fetching dashboard analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
};

/**
 * Get recent subscription events
 */
export const getRecentSubscriptions = async (req: Request, res: Response) => {
  try {
    const { limit } = pagingOf(req.query, 10);

    const events = await SubscriptionEvent.find({
      eventType: { $in: ['subscription_purchased', 'subscription_canceled', 'subscription_renewed'] },
    })
      .sort({ eventDate: -1 })
      .limit(limit)
      .populate('userId', 'name email')
      .lean();

    res.json({ events });
  } catch (error) {
    apiLogger.error('Error fetching subscription events:', error);
    res.status(500).json({ error: 'Failed to fetch subscription events' });
  }
};

/**
 * Helper function to track events from server-side
 */
export const trackServerEvent = async (
  eventType: AnalyticsEventType,
  category: AnalyticsCategory,
  action: string,
  options?: {
    userId?: string;
    label?: string;
    value?: number;
    pagePath?: string;
    targetType?: string;
    targetId?: string;
    metadata?: Record<string, any>;
  }
) => {
  try {
    const event = new Analytics({
      eventType,
      category,
      action,
      ...options,
      timestamp: new Date(),
    });
    await event.save();
    return event._id;
  } catch (error) {
    apiLogger.error('Error tracking server event:', error);
    return null;
  }
};
