import { Request, Response } from 'express';
import PageView from '../infrastructure/models/PageView';
import { Property } from '../../properties/models';
import { IUser } from '../../users/models';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { generatePropertyInsights, getSubscriptionInfo } from '../domain/viewInsights';

// @desc    Get dashboard overview with all stats
// @route   GET /api/view-stats/dashboard
// @access  Private
export const getDashboardOverview = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;
    const userId = String(currentUser._id);
    const subscriptionInfo = getSubscriptionInfo(currentUser);

    const properties = await Property.find({ sellerId: userId }).select('_id title views status isPromoted promotionTier price');
    const propertyIds = properties.map((p) => p._id);

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    // Today's views
    const todayViews = await PageView.countDocuments({
      entityType: 'property',
      entityId: { $in: propertyIds },
      createdAt: { $gte: todayStart },
    });

    const monthlyViews = await PageView.countDocuments({
      entityType: 'property',
      entityId: { $in: propertyIds },
      createdAt: { $gte: thirtyDaysAgo },
    });

    // Last month views (30-60 days ago) for comparison
    const lastMonthViews = await PageView.countDocuments({
      entityType: 'property',
      entityId: { $in: propertyIds },
      createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo },
    });

    // Last week views (7-14 days ago) for comparison
    const lastWeekViews = await PageView.countDocuments({
      entityType: 'property',
      entityId: { $in: propertyIds },
      createdAt: { $gte: fourteenDaysAgo, $lt: sevenDaysAgo },
    });

    const monthlyUniqueViews = await PageView.countDocuments({
      entityType: 'property',
      entityId: { $in: propertyIds },
      createdAt: { $gte: thirtyDaysAgo },
      isUnique: true,
    });

    const weeklyViews = await PageView.countDocuments({
      entityType: 'property',
      entityId: { $in: propertyIds },
      createdAt: { $gte: sevenDaysAgo },
    });

    const totalViews = properties.reduce((sum, p: any) => sum + (p.views || 0), 0);

    const recentActivity = subscriptionInfo.isPremium
      ? await PageView.find({
          entityType: 'property',
          entityId: { $in: propertyIds },
        })
          .sort({ createdAt: -1 })
          .limit(10)
          .populate('entityId', 'title')
      : [];

    const propertyStats = await PageView.aggregate([
      {
        $match: {
          entityType: 'property',
          entityId: { $in: propertyIds },
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: '$entityId',
          views: { $sum: 1 },
          uniqueViews: { $sum: { $cond: ['$isUnique', 1, 0] } },
        },
      },
      { $sort: { views: -1 } },
    ]);

    // Get device breakdown
    const deviceStats = await PageView.aggregate([
      {
        $match: {
          entityType: 'property',
          entityId: { $in: propertyIds },
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: '$deviceType',
          count: { $sum: 1 },
        },
      },
    ]);

    const deviceBreakdown = {
      desktop: deviceStats.find((d) => d._id === 'desktop')?.count || 0,
      mobile: deviceStats.find((d) => d._id === 'mobile')?.count || 0,
      tablet: deviceStats.find((d) => d._id === 'tablet')?.count || 0,
    };

    // Get traffic sources
    const trafficStats = await PageView.aggregate([
      {
        $match: {
          entityType: 'property',
          entityId: { $in: propertyIds },
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: '$referrerType',
          count: { $sum: 1 },
        },
      },
    ]);

    const trafficSources = {
      direct: trafficStats.find((t) => t._id === 'direct')?.count || 0,
      search: trafficStats.find((t) => t._id === 'search')?.count || 0,
      social: trafficStats.find((t) => t._id === 'social')?.count || 0,
      email: trafficStats.find((t) => t._id === 'email')?.count || 0,
      other: trafficStats.find((t) => t._id === 'other')?.count || 0,
    };

    // Get daily views for past 7 days
    const dailyViews = await PageView.aggregate([
      {
        $match: {
          entityType: 'property',
          entityId: { $in: propertyIds },
          createdAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Fill in missing days with 0
    const weeklyViewsData: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      const dayData = dailyViews.find((d) => d._id === dateStr);
      weeklyViewsData.push(dayData?.count || 0);
    }

    // Get hourly distribution for heatmap (last 7 days)
    const hourlyStats = await PageView.aggregate([
      {
        $match: {
          entityType: 'property',
          entityId: { $in: propertyIds },
          createdAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: { $hour: '$createdAt' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Fill in all 24 hours with counts
    const hourlyDistribution: number[] = Array(24).fill(0);
    hourlyStats.forEach((h) => {
      hourlyDistribution[h._id] = h.count;
    });

    // Calculate change percentages
    const monthlyChange = lastMonthViews > 0
      ? Math.round(((monthlyViews - lastMonthViews) / lastMonthViews) * 100)
      : monthlyViews > 0 ? 100 : 0;

    const weeklyChange = lastWeekViews > 0
      ? Math.round(((weeklyViews - lastWeekViews) / lastWeekViews) * 100)
      : weeklyViews > 0 ? 100 : 0;

    const statsMap = new Map(propertyStats.map((s) => [String(s._id), s]));
    const propertiesWithStats = properties.map((p: any) => ({
      id: p._id,
      title: p.title || 'Untitled',
      status: p.status,
      isPromoted: p.isPromoted,
      promotionTier: p.promotionTier,
      price: p.price,
      monthlyViews: statsMap.get(String(p._id))?.views || 0,
      monthlyUniqueViews: statsMap.get(String(p._id))?.uniqueViews || 0,
      totalViews: p.views || 0,
    }));

    const insights = subscriptionInfo.isPremium
      ? generatePropertyInsights(propertiesWithStats.map((p) => ({
          ...p,
          periodViews: p.monthlyViews,
          periodUniqueViews: p.monthlyUniqueViews,
          propertyId: p.id,
        })))
      : [];

    res.json({
      overview: {
        totalProperties: properties.length,
        activeProperties: properties.filter((p: any) => p.status === 'active').length,
        promotedProperties: properties.filter((p: any) => p.isPromoted).length,
        totalAllTimeViews: totalViews,
        todayViews,
        monthlyViews,
        monthlyUniqueViews,
        weeklyViews,
        avgViewsPerProperty: properties.length > 0 ? Math.round(monthlyViews / properties.length) : 0,
        // Change percentages for trend indicators
        monthlyChange,
        weeklyChange,
      },
      properties: propertiesWithStats.sort((a, b) => b.monthlyViews - a.monthlyViews),
      topPerformers: propertiesWithStats.sort((a, b) => b.monthlyViews - a.monthlyViews).slice(0, 3),
      needsAttention: propertiesWithStats
        .filter((p) => p.status === 'active' && p.monthlyViews < 5)
        .slice(0, 3),
      insights,
      recentActivity: recentActivity.map((a: any) => ({
        propertyTitle: a.entityId?.title || 'Unknown',
        deviceType: a.deviceType,
        referrerType: a.referrerType,
        createdAt: a.createdAt,
      })),
      deviceBreakdown: subscriptionInfo.isPremium ? deviceBreakdown : null,
      trafficSources: subscriptionInfo.isPremium ? trafficSources : null,
      weeklyViewsData: subscriptionInfo.isPremium ? weeklyViewsData : null,
      hourlyDistribution: subscriptionInfo.isPremium ? hourlyDistribution : null,
      subscriptionInfo,
      isLimited: !subscriptionInfo.isPremium,
    });
  } catch (error: any) {
    apiLogger.error('Get dashboard overview error:', error);
    res.status(500).json({ message: 'Error fetching dashboard' });
  }
};
