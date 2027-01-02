import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { IAgency } from '../infrastructure/models/Agency';
import { Property } from '../../properties/models';
import { User } from '../../users/models';
import { Inquiry } from '../../messaging/models';
import { PromotionCoupon } from '../../billing/models';
import { agencyLogger } from '../../../infrastructure/logging/logger';
import { ownWork, mayManage } from './dashboardScope';

// @desc    Get agency dashboard overview with aggregated stats
// @route   GET /api/agency-dashboard/:agencyId/overview
// @access  Private (Agency owner/admin)
export const getOverview = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const agency = req.agency as IAgency;
    const agentUserIds = ownWork(req).map((id) => new mongoose.Types.ObjectId(id));

    // Start of current month for "this month" queries
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Date range for trend data (last 14 days)
    const trendStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    // Run aggregations in parallel
    const [
      activeListingsCount,
      totalPropertyViews,
      inquiriesThisMonth,
      totalInquiries,
      recentInquiriesRaw,
      topPropertiesRaw,
      inquiryTrend,
    ] = await Promise.all([
      // Active listings from agency agents (only those posted as agent role)
      Property.countDocuments({
        sellerId: { $in: agentUserIds },
        status: 'active',
        createdAsRole: 'agent',
      }),

      // Total views across all agency properties (only agent-posted)
      Property.aggregate([
        { $match: { sellerId: { $in: agentUserIds }, createdAsRole: 'agent' } },
        { $group: { _id: null, totalViews: { $sum: '$views' } } },
      ]),

      // Inquiries this month on agency properties
      Inquiry.countDocuments({
        recipientId: { $in: agentUserIds },
        createdAt: { $gte: startOfMonth },
      }),

      // Total inquiries on agency properties (all time)
      Inquiry.countDocuments({
        recipientId: { $in: agentUserIds },
      }),

      // Recent inquiries (last 5)
      Inquiry.find({ recipientId: { $in: agentUserIds } })
        .select('propertyTitle buyerName message status recipientName recipientId createdAt readAt repliedAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      // Top 5 properties by views (only agent-posted)
      Property.find({ sellerId: { $in: agentUserIds }, status: 'active', createdAsRole: 'agent' })
        .select('title imageUrl price status views inquiries createdByName listingType createdAt')
        .sort({ views: -1 })
        .limit(5)
        .lean(),

      // Inquiry trend by day (last 14 days)
      Inquiry.aggregate([
        {
          $match: {
            recipientId: { $in: agentUserIds },
            createdAt: { $gte: trendStart },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const views = totalPropertyViews[0]?.totalViews || 0;
    const conversionRate = views > 0
      ? parseFloat(((totalInquiries / views) * 100).toFixed(2))
      : 0;

    // Build views trend from property creation dates (approximate)
    const viewsTrend = inquiryTrend.map((point: { _id: string; count: number }) => ({
      date: point._id,
      value: Math.round(point.count * (views / Math.max(totalInquiries, 1))),
    }));

    // Map recent inquiries to dashboard format
    const recentInquiries = recentInquiriesRaw.map((i: any) => ({
      id: String(i._id),
      propertyTitle: i.propertyTitle || '',
      buyerName: i.buyerName || '',
      message: i.message || '',
      date: i.createdAt,
      status: i.repliedAt ? 'responded' : i.readAt ? 'in-progress' : 'new',
      assignedAgentName: i.recipientName || '',
      agentId: String(i.recipientId || ''),
    }));

    // Map top properties to dashboard format
    const topProperties = topPropertiesRaw.map((p: any) => ({
      id: String(p._id),
      title: p.title || '',
      image: p.imageUrl || '',
      price: p.price || 0,
      status: p.status || 'draft',
      assignedAgent: p.createdByName || '',
      views: p.views || 0,
      inquiries: p.inquiries || 0,
      listedAt: p.createdAt,
      propertyType: p.listingType || 'other',
    }));

    // Build inquiry trend as TimeSeriesPoint[]
    const inquiriesTrend = inquiryTrend.map((point: { _id: string; count: number }) => ({
      date: point._id,
      value: point.count,
    }));

    res.status(200).json({
      activeListings: activeListingsCount,
      totalAgents: agency.agents.length,
      // Money, exports and handing out leads are for the owner and admins; the page hides them for others.
      canManage: mayManage(req),
      inquiriesThisMonth,
      totalPropertyViews: views,
      totalViews: views,
      conversionRate,
      subscriptionStatus: agency.subscription.status,
      subscription: {
        status: agency.subscription.status,
        expiresAt: agency.subscription.expiresAt,
        autoRenew: agency.subscription.autoRenew,
      },
      recentInquiries,
      topProperties,
      viewsTrend,
      inquiriesTrend,
      promotionCoupons: {
        available: agency.promotionCoupons.available,
        used: agency.promotionCoupons.used,
        monthly: agency.promotionCoupons.monthly,
      },
      stats: agency.stats,
    });
  } catch (error: any) {
    agencyLogger.error('Get dashboard overview error:', error);
    res.status(500).json({ message: 'Error fetching dashboard overview' });
  }
};

// @desc    Get agency financial overview (revenue, subscription costs, etc.)
// @route   GET /api/agency-dashboard/:agencyId/financial
// @access  Private (Agency owner/admin)
export const getFinancial = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const agency = req.agency as IAgency;
    const agentUserIds = ownWork(req).map((id) => new mongoose.Types.ObjectId(id));

    // Revenue from sold and rented properties
    const [soldRevenue, rentedRevenue, promotedCount] = await Promise.all([
      Property.aggregate([
        {
          $match: {
            sellerId: { $in: agentUserIds },
            status: 'sold',
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$price' },
            count: { $sum: 1 },
            avgPrice: { $avg: '$price' },
          },
        },
      ]),

      Property.aggregate([
        {
          $match: {
            sellerId: { $in: agentUserIds },
            status: 'rented',
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$price' },
            count: { $sum: 1 },
            avgPrice: { $avg: '$price' },
          },
        },
      ]),

      Property.countDocuments({
        sellerId: { $in: agentUserIds },
        isPromoted: true,
      }),
    ]);

    const sold = soldRevenue[0] || { totalRevenue: 0, count: 0, avgPrice: 0 };
    const rented = rentedRevenue[0] || { totalRevenue: 0, count: 0, avgPrice: 0 };

    res.status(200).json({
      subscription: {
        status: agency.subscription.status,
        amount: agency.subscription.amount,
        currency: agency.subscription.currency,
        startDate: agency.subscription.startDate,
        expiresAt: agency.subscription.expiresAt,
        autoRenew: agency.subscription.autoRenew,
      },
      sales: {
        totalRevenue: sold.totalRevenue,
        count: sold.count,
        avgPrice: parseFloat((sold.avgPrice || 0).toFixed(2)),
      },
      rentals: {
        totalRevenue: rented.totalRevenue,
        count: rented.count,
        avgPrice: parseFloat((rented.avgPrice || 0).toFixed(2)),
      },
      promotedListings: promotedCount,
      promotionCoupons: await (async () => {
        // Fetch real promotion coupon codes from PromotionCoupon model
        const ownerIdStr = String(agency.ownerId);
        const allAgencyUserIds = [ownerIdStr, ...agency.agents.map((id) => String(id))];
        const promoCoupons = await PromotionCoupon.find({
          generatedForUserId: { $in: allAgencyUserIds.map((id) => new mongoose.Types.ObjectId(id)) },
        })
          .sort({ createdAt: -1 })
          .limit(30)
          .lean();

        const coupons = await Promise.all(
          promoCoupons.map(async (pc) => {
            let usedByInfo = null;
            if (pc.usageHistory && pc.usageHistory.length > 0) {
              const lastUsage = pc.usageHistory[pc.usageHistory.length - 1];
              try {
                const user = await User.findById(lastUsage.userId, 'name email').lean();
                if (user) {
                  usedByInfo = { id: String((user as any)._id), name: (user as any).name, email: (user as any).email };
                }
              } catch {
                // user may have been deleted
              }
            }
            const isUsed = pc.currentTotalUses > 0;
            const isExpired = pc.status === 'expired' || pc.status === 'disabled' || new Date(pc.validUntil) < new Date();
            return {
              code: pc.code,
              status: isUsed ? 'used' as const : isExpired ? 'expired' as const : 'available' as const,
              generatedAt: pc.createdAt,
              expiresAt: pc.validUntil,
              usedBy: usedByInfo,
              usedAt: pc.usageHistory && pc.usageHistory.length > 0
                ? pc.usageHistory[pc.usageHistory.length - 1].usedAt
                : null,
            };
          })
        );

        return {
          available: agency.promotionCoupons.available,
          used: agency.promotionCoupons.used,
          monthly: agency.promotionCoupons.monthly,
          coupons,
        };
      })(),
      agentCoupons: {
        total: agency.agentCoupons.length,
        available: agency.agentCoupons.filter((c) => c.status === 'available').length,
        used: agency.agentCoupons.filter((c) => c.status === 'used').length,
        expired: agency.agentCoupons.filter((c) => c.status === 'expired').length,
        coupons: await Promise.all(
          agency.agentCoupons.map(async (c) => {
            let usedByInfo = null;
            if (c.usedBy) {
              try {
                const user = await mongoose.model('User').findById(c.usedBy, 'name email').lean();
                if (user) {
                  usedByInfo = { id: String((user as any)._id), name: (user as any).name, email: (user as any).email };
                }
              } catch {
                // user may have been deleted
              }
            }
            return {
              code: c.code,
              status: c.status,
              generatedAt: c.generatedAt,
              expiresAt: c.expiresAt,
              usedBy: usedByInfo,
              usedAt: c.usedAt || null,
            };
          })
        ),
      },
    });
  } catch (error: any) {
    agencyLogger.error('Get financial error:', error);
    res.status(500).json({ message: 'Error fetching financial data' });
  }
};
