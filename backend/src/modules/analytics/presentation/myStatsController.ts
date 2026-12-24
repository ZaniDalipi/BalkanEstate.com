import { Request, Response } from 'express';
import PageView from '../infrastructure/models/PageView';
import { Property } from '../../properties/models';
import { Agent, Agency } from '../../agencies/models';
import { IUser } from '../../users/models';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { getEntityStats } from './entityStatsController';
import { generatePropertyInsights, getSubscriptionInfo } from '../domain/viewInsights';

// @desc    Get aggregated stats for user's properties with insights
// @route   GET /api/view-stats/my-properties
// @access  Private
export const getMyPropertiesStats = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;
    const userId = String(currentUser._id);
    const { period = '30d' } = req.query;
    const subscriptionInfo = getSubscriptionInfo(currentUser);

    const properties = await Property.find({ sellerId: userId }).select(
      '_id title views viewStats status isPromoted promotionTier price createdAt imageUrl city country beds baths sqft propertyType saves inquiries'
    );

    if (properties.length === 0) {
      res.json({
        totalProperties: 0,
        totalViews: 0,
        uniqueViews: 0,
        propertiesStats: [],
        insights: [],
        subscriptionInfo,
      });
      return;
    }

    let startDate: Date;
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
      default:
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    }

    const propertyIds = properties.map((p) => p._id);

    const aggregatedStats = await PageView.aggregate([
      {
        $match: {
          entityType: 'property',
          entityId: { $in: propertyIds },
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: '$entityId',
          views: { $sum: 1 },
          uniqueViews: { $sum: { $cond: ['$isUnique', 1, 0] } },
          avgDuration: { $avg: '$duration' },
        },
      },
    ]);

    const statsMap = new Map(aggregatedStats.map((s) => [String(s._id), s]));

    // Daily views per property over this period and the one before it:
    // the current days feed each row's sparkline, the earlier total its trend.
    const periodMs = Date.now() - startDate.getTime();
    const previousStart = new Date(startDate.getTime() - periodMs);
    const dailyByProperty = await PageView.aggregate([
      {
        $match: {
          entityType: 'property',
          entityId: { $in: propertyIds },
          createdAt: { $gte: previousStart },
        },
      },
      {
        $group: {
          _id: {
            entityId: '$entityId',
            day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          },
          views: { $sum: 1 },
        },
      },
    ]);

    const periodDays = Math.max(1, Math.round(periodMs / (24 * 60 * 60 * 1000)));
    const dayKeys = Array.from({ length: periodDays }, (_, i) =>
      new Date(Date.now() - (periodDays - 1 - i) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    );
    const startKey = startDate.toISOString().slice(0, 10);
    const dailyMap = new Map<string, Map<string, number>>();
    const previousMap = new Map<string, number>();
    for (const row of dailyByProperty) {
      const id = String(row._id.entityId);
      if (row._id.day < startKey) {
        previousMap.set(id, (previousMap.get(id) || 0) + row.views);
      } else {
        if (!dailyMap.has(id)) dailyMap.set(id, new Map());
        dailyMap.get(id)!.set(row._id.day, row.views);
      }
    }

    const propertiesStats = properties.map((p: any) => {
      const id = String(p._id);
      const stats = statsMap.get(id) || { views: 0, uniqueViews: 0, avgDuration: 0 };
      const days = dailyMap.get(id);
      return {
        propertyId: p._id,
        title: p.title || 'Untitled Property',
        status: p.status,
        isPromoted: p.isPromoted,
        promotionTier: p.promotionTier,
        price: p.price,
        createdAt: p.createdAt,
        imageUrl: p.imageUrl,
        city: p.city,
        country: p.country,
        beds: p.beds,
        baths: p.baths,
        sqft: p.sqft,
        propertyType: p.propertyType,
        saves: p.saves || 0,
        inquiries: p.inquiries || 0,
        totalViews: p.views || 0,
        periodViews: stats.views,
        periodUniqueViews: stats.uniqueViews,
        avgDuration: Math.round(stats.avgDuration || 0),
        previousPeriodViews: previousMap.get(id) || 0,
        dailyViews: dayKeys.map((day) => days?.get(day) || 0),
      };
    });

    const totalViews = propertiesStats.reduce((sum, p) => sum + p.periodViews, 0);
    const totalUniqueViews = propertiesStats.reduce((sum, p) => sum + p.periodUniqueViews, 0);

    // For FREE users, return basic stats only
    if (!subscriptionInfo.isPremium) {
      res.json({
        period,
        totalProperties: properties.length,
        totalViews,
        uniqueViews: totalUniqueViews,
        propertiesStats: propertiesStats.map((p) => ({
          propertyId: p.propertyId,
          title: p.title,
          status: p.status,
          price: p.price,
          imageUrl: p.imageUrl,
          city: p.city,
          country: p.country,
          beds: p.beds,
          sqft: p.sqft,
          propertyType: p.propertyType,
          totalViews: p.totalViews,
          periodViews: p.periodViews,
        })),
        subscriptionInfo,
        isLimited: true,
        upgradeMessage: 'Upgrade to Pro to access smart insights, property comparisons, and promotion recommendations.',
      });
      return;
    }

    // Generate insights for PREMIUM users
    const insights = generatePropertyInsights(propertiesStats);
    const sortedByViews = [...propertiesStats].sort((a, b) => b.periodViews - a.periodViews);

    res.json({
      period,
      totalProperties: properties.length,
      totalViews,
      uniqueViews: totalUniqueViews,
      avgViewsPerProperty: properties.length > 0 ? Math.round(totalViews / properties.length) : 0,
      propertiesStats: sortedByViews,
      insights,
      topPerformers: sortedByViews.slice(0, 3),
      underperformers: sortedByViews.filter((p) => p.status === 'active').slice(-3).reverse(),
      subscriptionInfo,
      isLimited: false,
    });
  } catch (error: any) {
    apiLogger.error('Get my properties stats error:', error);
    res.status(500).json({ message: 'Error fetching statistics' });
  }
};

// @desc    Get agent's view stats
// @route   GET /api/view-stats/my-agent-profile
// @access  Private
export const getMyAgentStats = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const userId = String((req.user as IUser)._id);
    const agent = await Agent.findOne({ userId });
    if (!agent) {
      res.status(404).json({ message: 'Agent profile not found' });
      return;
    }

    req.params.entityType = 'agent';
    req.params.entityId = String(agent._id);
    return getEntityStats(req, res);
  } catch (error: any) {
    apiLogger.error('Get my agent stats error:', error);
    res.status(500).json({ message: 'Error fetching statistics' });
  }
};

// @desc    Get agency's view stats
// @route   GET /api/view-stats/my-agency
// @access  Private (agency owner/admin only)
export const getMyAgencyStats = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const userId = String((req.user as IUser)._id);
    const agency = await Agency.findOne({
      $or: [{ ownerId: userId }, { admins: userId }],
    });

    if (!agency) {
      res.status(404).json({ message: 'Agency not found or not authorized' });
      return;
    }

    req.params.entityType = 'agency';
    req.params.entityId = String(agency._id);
    return getEntityStats(req, res);
  } catch (error: any) {
    apiLogger.error('Get my agency stats error:', error);
    res.status(500).json({ message: 'Error fetching statistics' });
  }
};
