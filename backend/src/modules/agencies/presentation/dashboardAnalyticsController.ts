import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { IAgency } from '../infrastructure/models/Agency';
import { Property } from '../../properties/models';
import { User } from '../../users/models';
import { Inquiry } from '../../messaging/models';
import { agencyLogger } from '../../../infrastructure/logging/logger';
import { formatResponseTime } from './agencyDashboardShared';

// @desc    Get agency analytics (views, inquiries, conversions over time)
// @route   GET /api/agency-dashboard/:agencyId/analytics
// @access  Private (Agency owner/admin)
export const getAnalytics = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const agency = req.agency as IAgency;
    const { period = '30d' } = req.query;

    const agentUserIds = agency.agents.map((id) => new mongoose.Types.ObjectId(String(id)));

    // Calculate date range based on period
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case '1y':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // Run analytics queries in parallel
    const [
      propertyStats,
      inquiryTrend,
      topProperties,
      statusBreakdown,
      listingTypeBreakdown,
      agentPropertyStats,
      viewsByDay,
    ] = await Promise.all([
      // Aggregate property metrics
      Property.aggregate([
        { $match: { sellerId: { $in: agentUserIds } } },
        {
          $group: {
            _id: null,
            totalProperties: { $sum: 1 },
            totalViews: { $sum: '$views' },
            totalSaves: { $sum: '$saves' },
            totalInquiries: { $sum: '$inquiries' },
            avgPrice: { $avg: '$price' },
          },
        },
      ]),

      // Inquiry trend by day within the period
      Inquiry.aggregate([
        {
          $match: {
            recipientId: { $in: agentUserIds },
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Top 5 most viewed properties
      Property.find({ sellerId: { $in: agentUserIds }, status: 'active' })
        .select('title price city country views saves inquiries imageUrl createdByName')
        .sort({ views: -1 })
        .limit(5)
        .lean(),

      // Properties by status breakdown
      Property.aggregate([
        { $match: { sellerId: { $in: agentUserIds } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),

      // Properties by listing type breakdown
      Property.aggregate([
        { $match: { sellerId: { $in: agentUserIds } } },
        { $group: { _id: '$listingType', count: { $sum: 1 } } },
      ]),

      // Per-agent stats for comparison chart
      Property.aggregate([
        { $match: { sellerId: { $in: agentUserIds } } },
        {
          $group: {
            _id: '$sellerId',
            listings: { $sum: 1 },
            views: { $sum: '$views' },
            inquiries: { $sum: '$inquiries' },
          },
        },
      ]),

      // Views trend by property creation date (approximate daily activity)
      Property.aggregate([
        {
          $match: {
            sellerId: { $in: agentUserIds },
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            totalViews: { $sum: '$views' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    // Build agent comparison data
    const agentComparisonRaw = agentPropertyStats as Array<{
      _id: mongoose.Types.ObjectId;
      listings: number;
      views: number;
      inquiries: number;
    }>;

    // Pre-calculate avg response times for all agents in this agency
    const analyticsResponseTimeAgg = await Inquiry.aggregate([
      {
        $match: {
          recipientId: { $in: agentUserIds },
          repliedAt: { $exists: true, $ne: null },
        },
      },
      {
        $group: {
          _id: '$recipientId',
          avgMs: { $avg: { $subtract: ['$repliedAt', '$createdAt'] } },
        },
      },
    ]);
    const analyticsResponseTimeMap = new Map<string, number>(
      analyticsResponseTimeAgg.map((r: { _id: mongoose.Types.ObjectId; avgMs: number }) => [
        String(r._id),
        r.avgMs,
      ])
    );

    const agentComparison = await Promise.all(
      agentComparisonRaw.map(async (stat) => {
        const agent = await User.findById(stat._id).select('name').lean();
        const agentInquiries = await Inquiry.countDocuments({
          recipientId: stat._id,
          createdAt: { $gte: startDate },
        });
        return {
          agentId: String(stat._id),
          agentName: agent?.name || 'Unknown',
          listings: stat.listings,
          inquiries: agentInquiries,
          views: stat.views,
          responseTime: formatResponseTime(analyticsResponseTimeMap.get(String(stat._id))),
        };
      })
    );

    // Build viewsOverTime from property daily data
    const viewsOverTime = (viewsByDay as Array<{ _id: string; totalViews: number }>).map(
      (point) => ({
        date: point._id,
        value: point.totalViews,
      })
    );

    const stats = propertyStats[0] || {
      totalProperties: 0,
      totalViews: 0,
      totalSaves: 0,
      totalInquiries: 0,
      avgPrice: 0,
    };

    res.status(200).json({
      period,
      stats: {
        totalProperties: stats.totalProperties,
        totalViews: stats.totalViews,
        totalSaves: stats.totalSaves,
        totalInquiries: stats.totalInquiries,
        avgPrice: parseFloat((stats.avgPrice || 0).toFixed(2)),
        conversionRate:
          stats.totalViews > 0
            ? parseFloat(((stats.totalInquiries / stats.totalViews) * 100).toFixed(2))
            : 0,
      },
      inquiryTrend,
      viewsOverTime,
      agentComparison,
      topProperties,
      statusBreakdown: statusBreakdown.reduce(
        (acc: Record<string, number>, item) => {
          acc[item._id] = item.count;
          return acc;
        },
        {}
      ),
      listingTypeBreakdown: listingTypeBreakdown.reduce(
        (acc: Record<string, number>, item) => {
          acc[item._id] = item.count;
          return acc;
        },
        {}
      ),
    });
  } catch (error: any) {
    agencyLogger.error('Get analytics error:', error);
    res.status(500).json({ message: 'Error fetching analytics' });
  }
};

// @desc    Export agency analytics data as JSON (for CSV generation on client)
// @route   GET /api/agency-dashboard/:agencyId/analytics/export
// @access  Private (Agency owner/admin)
export const exportAnalytics = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const agency = req.agency as IAgency;
    const { period = '30d' } = req.query;

    const agentUserIds = agency.agents.map((id) => new mongoose.Types.ObjectId(String(id)));

    const now = new Date();
    let startDate: Date;

    switch (period) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case '1y':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // Fetch all properties for the export
    const [properties, inquiries] = await Promise.all([
      Property.find({
        sellerId: { $in: agentUserIds },
      })
        .select(
          'title status listingType price city country beds baths sqft views saves inquiries createdByName sellerId createdAt updatedAt'
        )
        .sort({ createdAt: -1 })
        .lean(),

      Inquiry.find({
        recipientId: { $in: agentUserIds },
        createdAt: { $gte: startDate },
      })
        .select(
          'type status buyerName buyerEmail propertyTitle recipientName createdAt readAt repliedAt'
        )
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    // Per-agent summary
    const agentSummary = await Promise.all(
      agency.agents.map(async (agentUserId) => {
        const agentObjId = new mongoose.Types.ObjectId(String(agentUserId));
        const agent = await User.findById(agentObjId).select('name email').lean();

        const agentProperties = properties.filter(
          (p) => String(p.sellerId) === String(agentUserId)
        );
        const agentInquiries = inquiries.filter(
          (i) => String(i.recipientId) === String(agentUserId)
        );

        return {
          agentId: String(agentUserId),
          name: agent?.name || 'Unknown',
          email: agent?.email || '',
          totalProperties: agentProperties.length,
          activeListings: agentProperties.filter((p) => p.status === 'active').length,
          totalViews: agentProperties.reduce((sum, p) => sum + (p.views || 0), 0),
          totalInquiries: agentInquiries.length,
        };
      })
    );

    res.status(200).json({
      exportDate: now.toISOString(),
      period,
      agencyName: agency.name,
      properties,
      inquiries,
      agentSummary,
    });
  } catch (error: any) {
    agencyLogger.error('Export analytics error:', error);
    res.status(500).json({ message: 'Error exporting analytics' });
  }
};
