import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Agency, { IAgency } from '../infrastructure/models/Agency';
import { Property } from '../../properties/models';
import { User } from '../../users/models';
import { Inquiry } from '../../messaging/models';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { agencyLogger } from '../../../infrastructure/logging/logger';
import { formatResponseTime, parsePagination } from './agencyDashboardShared';
import { ownWork, mayManage } from './dashboardScope';

// @desc    Get list of agency agents with details
// @route   GET /api/agency-dashboard/:agencyId/agents
// @access  Private (Agency owner/admin)
export const getAgents = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const agency = req.agency as IAgency;
    const { page, limit, skip } = parsePagination(req.query);

    // Populate agents with useful fields
    const populatedAgency = await Agency.findById(agency._id)
      .populate(
        'agents',
        'name email phone avatarUrl avatarOptions gender role stats listingsCount agentId licenseNumber'
      )
      .lean();

    if (!populatedAgency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    const allAgents = (populatedAgency.agents as any[]) || [];
    const total = allAgents.length;

    // Calculate average response time per agent from replied inquiries
    const allAgentObjectIds = allAgents.map((a) => new mongoose.Types.ObjectId(String(a._id)));
    const responseTimeAgg = await Inquiry.aggregate([
      {
        $match: {
          recipientId: { $in: allAgentObjectIds },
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
    const responseTimeMap = new Map<string, number>(
      responseTimeAgg.map((r: { _id: mongoose.Types.ObjectId; avgMs: number }) => [
        String(r._id),
        r.avgMs,
      ])
    );

    // Apply pagination to the populated array
    const paginatedAgents = allAgents.slice(skip, skip + limit).map((agent) => {
      const agentDetail = populatedAgency.agentDetails?.find(
        (ad) => String(ad.userId) === String(agent._id)
      );

      return {
        id: agent._id,
        name: agent.name,
        email: agent.email,
        phone: agent.phone,
        avatarUrl: agent.avatarUrl,
        role: agent.role,
        agentId: agent.agentId,
        licenseNumber: agent.licenseNumber,
        stats: agent.stats || {},
        listingsCount: agent.listingsCount || 0,
        joinedAt: agentDetail?.joinedAt,
        isActive: agentDetail?.isActive ?? true,
        couponCode: mayManage(req) ? agentDetail?.couponCode : undefined,
        avgResponseTime: formatResponseTime(responseTimeMap.get(String(agent._id))),
      };
    });

    res.status(200).json({
      agents: paginatedAgents,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    agencyLogger.error('Get agents error:', error);
    res.status(500).json({ message: 'Error fetching agents' });
  }
};

// @desc    Get individual agent performance metrics
// @route   GET /api/agency-dashboard/:agencyId/agents/:agentId/performance
// @access  Private (Agency owner/admin)
export const getAgentPerformance = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const agency = req.agency as IAgency;

    const agentId = getObjectIdParam(req, res, 'agentId');
    if (!agentId) return;

    // Verify the agent belongs to this agency
    const isAgencyAgent = agency.agents.some(
      (id) => String(id) === agentId
    );
    if (!isAgencyAgent || !ownWork(req).includes(agentId)) {
      res.status(404).json({ message: 'Agent not found in this agency' });
      return;
    }

    const agentObjectId = new mongoose.Types.ObjectId(agentId);

    // Fetch agent user details
    const agent = await User.findById(agentId)
      .select('name email avatarUrl avatarOptions gender stats listingsCount')
      .lean();

    if (!agent) {
      res.status(404).json({ message: 'Agent user not found' });
      return;
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    // Run performance queries in parallel
    const [
      activeListings,
      soldListings,
      rentedListings,
      propertyViewsAgg,
      inquiriesThisMonth,
      inquiriesLastMonth,
      totalInquiries,
    ] = await Promise.all([
      Property.countDocuments({ sellerId: agentObjectId, status: 'active' }),
      Property.countDocuments({ sellerId: agentObjectId, status: 'sold' }),
      Property.countDocuments({ sellerId: agentObjectId, status: 'rented' }),
      Property.aggregate([
        { $match: { sellerId: agentObjectId } },
        {
          $group: {
            _id: null,
            totalViews: { $sum: '$views' },
            totalSaves: { $sum: '$saves' },
            totalInquiries: { $sum: '$inquiries' },
          },
        },
      ]),
      Inquiry.countDocuments({
        recipientId: agentObjectId,
        createdAt: { $gte: startOfMonth },
      }),
      Inquiry.countDocuments({
        recipientId: agentObjectId,
        createdAt: { $gte: startOfLastMonth, $lt: startOfMonth },
      }),
      Inquiry.countDocuments({ recipientId: agentObjectId }),
    ]);

    const viewsData = propertyViewsAgg[0] || { totalViews: 0, totalSaves: 0, totalInquiries: 0 };

    res.status(200).json({
      agent: {
        id: agent._id,
        name: agent.name,
        email: agent.email,
        avatarUrl: agent.avatarUrl,
      },
      performance: {
        activeListings,
        soldListings,
        rentedListings,
        totalViews: viewsData.totalViews,
        totalSaves: viewsData.totalSaves,
        totalPropertyInquiries: viewsData.totalInquiries,
        inquiriesThisMonth,
        inquiriesLastMonth,
        totalInquiries,
        conversionRate:
          viewsData.totalViews > 0
            ? parseFloat(((totalInquiries / viewsData.totalViews) * 100).toFixed(2))
            : 0,
      },
      stats: agent.stats || {},
    });
  } catch (error: any) {
    agencyLogger.error('Get agent performance error:', error);
    res.status(500).json({ message: 'Error fetching agent performance' });
  }
};
