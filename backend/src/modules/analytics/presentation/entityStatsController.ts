import { Request, Response } from 'express';
import PageView, { EntityType } from '../infrastructure/models/PageView';
import { Property } from '../../properties/models';
import { Agent, Agency } from '../../agencies/models';
import { IUser } from '../../users/models';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { getParam, getObjectIdParam } from '../../../shared/utils/validateParams';
import { getSubscriptionInfo } from '../domain/viewInsights';

/**
 * Find entity by type and ID - avoids TypeScript union type issues with Model.findById
 */
const findEntityById = async (entityType: EntityType, entityId: string): Promise<any> => {
  switch (entityType) {
    case 'property':
      return Property.findById(entityId);
    case 'agent':
      return Agent.findById(entityId);
    case 'agency':
      return Agency.findById(entityId);
    default:
      return null;
  }
};

// @desc    Get view statistics for an entity (with subscription gating)
// @route   GET /api/view-stats/:entityType/:entityId
// @access  Private (owner only)
export const getEntityStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const entityType = getParam(req, 'entityType');
    const entityId = getObjectIdParam(req, res, 'entityId');
    if (!entityId) return;
    const { period = '30d' } = req.query;

    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;
    const subscriptionInfo = getSubscriptionInfo(currentUser);

    if (!['property', 'agent', 'agency'].includes(entityType)) {
      res.status(400).json({ message: 'Invalid entityType' });
      return;
    }

    const entity = await findEntityById(entityType as EntityType, entityId);
    if (!entity) {
      res.status(404).json({ message: 'Entity not found' });
      return;
    }

    const userId = String(currentUser._id);
    let isOwner = false;

    if (entityType === 'property') {
      isOwner = String(entity.sellerId) === userId;
    } else if (entityType === 'agent') {
      isOwner = String(entity.userId) === userId;
    } else if (entityType === 'agency') {
      isOwner = String(entity.ownerId) === userId ||
        (entity.admins && entity.admins.some((a: any) => String(a) === userId));
    }

    if (!isOwner) {
      res.status(403).json({ message: 'Not authorized to view these statistics' });
      return;
    }

    let startDate: Date;
    const endDate = new Date();

    switch (period) {
      case '7d':
        startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
        break;
      case 'all':
        startDate = new Date(0);
        break;
      default:
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    }

    const basicStats = await PageView.aggregate([
      {
        $match: {
          entityType,
          entityId: entity._id,
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: null,
          totalViews: { $sum: 1 },
          uniqueViews: { $sum: { $cond: ['$isUnique', 1, 0] } },
        },
      },
    ]);

    // For FREE users, return only basic view count
    if (!subscriptionInfo.isPremium) {
      res.json({
        entityType,
        entityId,
        period,
        subscriptionInfo,
        stats: {
          totalViews: basicStats[0]?.totalViews || entity.views || 0,
          uniqueViews: basicStats[0]?.uniqueViews || 0,
        },
        isLimited: true,
        upgradeMessage: 'Upgrade to Pro to access detailed analytics, traffic sources, device breakdown, and daily trends.',
      });
      return;
    }

    // Full stats for PREMIUM users
    const viewStats = await PageView.aggregate([
      {
        $match: {
          entityType,
          entityId: entity._id,
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: null,
          totalViews: { $sum: 1 },
          uniqueViews: { $sum: { $cond: ['$isUnique', 1, 0] } },
          avgDuration: { $avg: '$duration' },
          desktopViews: { $sum: { $cond: [{ $eq: ['$deviceType', 'desktop'] }, 1, 0] } },
          mobileViews: { $sum: { $cond: [{ $eq: ['$deviceType', 'mobile'] }, 1, 0] } },
          tabletViews: { $sum: { $cond: [{ $eq: ['$deviceType', 'tablet'] }, 1, 0] } },
          directTraffic: { $sum: { $cond: [{ $eq: ['$referrerType', 'direct'] }, 1, 0] } },
          searchTraffic: { $sum: { $cond: [{ $eq: ['$referrerType', 'search'] }, 1, 0] } },
          socialTraffic: { $sum: { $cond: [{ $eq: ['$referrerType', 'social'] }, 1, 0] } },
          emailTraffic: { $sum: { $cond: [{ $eq: ['$referrerType', 'email'] }, 1, 0] } },
          otherTraffic: { $sum: { $cond: [{ $eq: ['$referrerType', 'other'] }, 1, 0] } },
        },
      },
    ]);

    const dailyViews = await PageView.aggregate([
      {
        $match: {
          entityType,
          entityId: entity._id,
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          views: { $sum: 1 },
          uniqueViews: { $sum: { $cond: ['$isUnique', 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const hourlyDistribution = await PageView.aggregate([
      {
        $match: {
          entityType,
          entityId: entity._id,
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: { $hour: '$createdAt' },
          views: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const topReferrers = await PageView.aggregate([
      {
        $match: {
          entityType,
          entityId: entity._id,
          createdAt: { $gte: startDate, $lte: endDate },
          referrer: { $exists: true, $ne: '' },
        },
      },
      {
        $group: {
          _id: '$referrer',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    const stats = viewStats[0] || {
      totalViews: 0,
      uniqueViews: 0,
      avgDuration: 0,
      desktopViews: 0,
      mobileViews: 0,
      tabletViews: 0,
      directTraffic: 0,
      searchTraffic: 0,
      socialTraffic: 0,
      emailTraffic: 0,
      otherTraffic: 0,
    };

    res.json({
      entityType,
      entityId,
      period,
      subscriptionInfo,
      stats: {
        ...stats,
        deviceBreakdown: {
          desktop: stats.desktopViews,
          mobile: stats.mobileViews,
          tablet: stats.tabletViews,
        },
        trafficSources: {
          direct: stats.directTraffic,
          search: stats.searchTraffic,
          social: stats.socialTraffic,
          email: stats.emailTraffic,
          other: stats.otherTraffic,
        },
      },
      dailyViews,
      hourlyDistribution,
      topReferrers,
      entityViewStats: entity.viewStats || {
        totalViews: entity.views || 0,
        uniqueViews: 0,
      },
      isLimited: false,
    });
  } catch (error: any) {
    apiLogger.error('Get entity stats error:', error);
    res.status(500).json({ message: 'Error fetching statistics' });
  }
};

// @desc    Get comparison stats (for dashboard)
// @route   GET /api/view-stats/comparison
// @access  Private
export const getComparisonStats = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;
    const userId = String(currentUser._id);
    const subscriptionInfo = getSubscriptionInfo(currentUser);

    const now = new Date();
    const thisWeekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const lastWeekStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    const thisMonthStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const lastMonthStart = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    const properties = await Property.find({ sellerId: userId }).select('_id');
    const propertyIds = properties.map((p) => p._id);

    const thisWeekViews = await PageView.countDocuments({
      entityType: 'property',
      entityId: { $in: propertyIds },
      createdAt: { $gte: thisWeekStart },
    });

    const lastWeekViews = await PageView.countDocuments({
      entityType: 'property',
      entityId: { $in: propertyIds },
      createdAt: { $gte: lastWeekStart, $lt: thisWeekStart },
    });

    const thisMonthViews = await PageView.countDocuments({
      entityType: 'property',
      entityId: { $in: propertyIds },
      createdAt: { $gte: thisMonthStart },
    });

    const lastMonthViews = await PageView.countDocuments({
      entityType: 'property',
      entityId: { $in: propertyIds },
      createdAt: { $gte: lastMonthStart, $lt: thisMonthStart },
    });

    const weeklyChange = lastWeekViews > 0
      ? Math.round(((thisWeekViews - lastWeekViews) / lastWeekViews) * 100)
      : thisWeekViews > 0 ? 100 : 0;

    const monthlyChange = lastMonthViews > 0
      ? Math.round(((thisMonthViews - lastMonthViews) / lastMonthViews) * 100)
      : thisMonthViews > 0 ? 100 : 0;

    if (subscriptionInfo.isPremium) {
      const thisWeekUnique = await PageView.countDocuments({
        entityType: 'property',
        entityId: { $in: propertyIds },
        createdAt: { $gte: thisWeekStart },
        isUnique: true,
      });

      const thisMonthUnique = await PageView.countDocuments({
        entityType: 'property',
        entityId: { $in: propertyIds },
        createdAt: { $gte: thisMonthStart },
        isUnique: true,
      });

      res.json({
        thisWeek: { views: thisWeekViews, uniqueViews: thisWeekUnique, change: weeklyChange },
        lastWeek: { views: lastWeekViews },
        thisMonth: { views: thisMonthViews, uniqueViews: thisMonthUnique, change: monthlyChange },
        lastMonth: { views: lastMonthViews },
        subscriptionInfo,
        isLimited: false,
      });
    } else {
      res.json({
        thisWeek: { views: thisWeekViews, change: weeklyChange },
        lastWeek: { views: lastWeekViews },
        thisMonth: { views: thisMonthViews, change: monthlyChange },
        lastMonth: { views: lastMonthViews },
        subscriptionInfo,
        isLimited: true,
      });
    }
  } catch (error: any) {
    apiLogger.error('Get comparison stats error:', error);
    res.status(500).json({ message: 'Error fetching comparison' });
  }
};
