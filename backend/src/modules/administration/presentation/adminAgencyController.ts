import { Request, Response } from 'express';
import { deleteAgencyMedia } from '../../media';
import { User } from '../../users/models';
import { Agency } from '../../agencies/models';
import { adminLogger } from '../../../infrastructure/logging/logger';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { pagingOf } from '../../../shared/utils/paging';

// @desc    Get all agencies with details
// @route   GET /api/admin/agencies
// @access  Private/Admin + VPN
export const getAllAgenciesAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page: pageNum, limit: limitNum, skip } = pagingOf(req.query, 50);

    const agencies = await Agency.find()
      .populate('ownerId', 'name email subscription')
      .populate('agents', 'name email role subscription agencyName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

    const total = await Agency.countDocuments();

    // Enhance agencies with subscription and coupon stats
    const enhancedAgencies = agencies.map((agency: any) => {
      // Count agent coupons
      const availableCoupons = agency.agentCoupons?.filter((c: any) => c.status === 'available').length || 0;
      const usedCoupons = agency.agentCoupons?.filter((c: any) => c.status === 'used').length || 0;
      const expiredCoupons = agency.agentCoupons?.filter((c: any) => c.status === 'expired').length || 0;

      // Count agents with active subscriptions
      const agentsWithSubscription = (agency.agents || []).filter((agent: any) =>
        agent.subscription?.tier === 'agency_agent' && agent.subscription?.status === 'active'
      ).length;

      return {
        ...agency,
        stats: {
          ...agency.stats,
          totalAgents: agency.agents?.length || 0,
          agentsWithSubscription,
          maxAgents: 6, // Enterprise plan: owner + 5 agents
          slotsRemaining: Math.max(0, 6 - (agency.agents?.length || 0)),
        },
        couponStats: {
          total: (agency.agentCoupons?.length || 0),
          available: availableCoupons,
          used: usedCoupons,
          expired: expiredCoupons,
        },
        subscription: {
          status: agency.subscription?.status,
          expiresAt: agency.subscription?.expiresAt,
          isActive: agency.subscription?.status === 'active' &&
                   agency.subscription?.expiresAt &&
                   new Date(agency.subscription.expiresAt) > new Date(),
        },
      };
    });

    res.json({
      agencies: enhancedAgencies,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalItems: total,
        itemsPerPage: limitNum,
      },
    });
  } catch (error: any) {
    adminLogger.error('Get agencies error:', error);
    res.status(500).json({ message: 'Error fetching agencies' });
  }
};

// @desc    Get single agency with full agent details
// @route   GET /api/admin/agencies/:id
// @access  Private/Admin + VPN
export const getAgencyDetailAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const agency = await Agency.findById(id)
      .populate('ownerId', 'name email phone subscription avatarUrl avatarOptions gender')
      .populate('agents', 'name email phone role subscription agencyName avatarUrl avatarOptions gender createdAt')
      .lean();

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Get detailed agent info with their coupon codes
    const agentDetails = (agency.agents || []).map((agent: any) => {
      // Find the coupon this agent used
      const agentCoupon = agency.agentCoupons?.find(
        (c: any) => String(c.usedBy) === String(agent._id)
      );

      return {
        _id: agent._id,
        name: agent.name,
        email: agent.email,
        phone: agent.phone,
        avatarUrl: agent.avatarUrl,
        createdAt: agent.createdAt,
        subscription: {
          tier: agent.subscription?.tier,
          status: agent.subscription?.status,
          listingsLimit: agent.subscription?.listingsLimit,
          activeListingsCount: agent.subscription?.activeListingsCount || 0,
          expiresAt: agent.subscription?.expiresAt,
        },
        coupon: agentCoupon ? {
          code: agentCoupon.code,
          usedAt: agentCoupon.usedAt,
          expiresAt: agentCoupon.expiresAt,
        } : null,
      };
    });

    // Coupon statistics
    const couponStats = {
      total: agency.agentCoupons?.length || 0,
      available: agency.agentCoupons?.filter((c: any) => c.status === 'available').length || 0,
      used: agency.agentCoupons?.filter((c: any) => c.status === 'used').length || 0,
      expired: agency.agentCoupons?.filter((c: any) => c.status === 'expired').length || 0,
      coupons: agency.agentCoupons?.map((c: any) => ({
        code: c.code,
        status: c.status,
        generatedAt: c.generatedAt,
        expiresAt: c.expiresAt,
        usedBy: c.usedBy,
        usedAt: c.usedAt,
      })) || [],
    };

    res.json({
      agency: {
        _id: agency._id,
        name: agency.name,
        email: agency.email,
        phone: agency.phone,
        website: agency.website,
        address: agency.address,
        city: agency.city,
        country: agency.country,
        logo: agency.logo,
        coverImage: agency.coverImage,
        owner: agency.ownerId,
        invitationCode: agency.invitationCode,
        createdAt: agency.createdAt,
        subscription: {
          status: agency.subscription?.status,
          expiresAt: agency.subscription?.expiresAt,
          isActive: agency.subscription?.status === 'active' &&
                   agency.subscription?.expiresAt &&
                   new Date(agency.subscription.expiresAt) > new Date(),
        },
        stats: {
          totalAgents: agentDetails.length,
          agentsWithActiveSubscription: agentDetails.filter(a => a.subscription.status === 'active').length,
          maxAgents: 6,
          slotsRemaining: Math.max(0, 6 - agentDetails.length),
          totalListings: agency.stats?.totalListings || 0,
          activeListings: agency.stats?.activeListings || 0,
        },
      },
      agents: agentDetails,
      couponStats,
    });
  } catch (error: any) {
    adminLogger.error('Get agency detail error:', error);
    res.status(500).json({ message: 'Error fetching agency details' });
  }
};

// @desc    Update agency details
// @route   PATCH /api/admin/agencies/:id
// @access  Private/Admin
export const updateAgency = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const updates = req.body;

    // Prevent updating certain fields through this endpoint
    delete updates.ownerId;
    delete updates.agents;
    delete updates.slug; // Slug should be managed separately

    const agency = await Agency.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
      context: 'query'
    })
      .populate('ownerId', 'name email')
      .populate('agents', 'name email role');

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    res.json({
      message: 'Agency updated successfully',
      agency,
    });
  } catch (error: any) {
    adminLogger.error('Update agency error:', error);

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map((err: any) => err.message);
      res.status(400).json({ message: 'Validation error', errors });
      return;
    }

    res.status(500).json({ message: 'Error updating agency' });
  }
};

// @desc    Delete agency
// @route   DELETE /api/admin/agencies/:id
// @access  Private/Admin
export const deleteAgency = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const agency = await Agency.findById(id);
    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Unassign all agents from this agency
    await User.updateMany(
      { agencyId: id },
      { $unset: { agencyId: '', agencyName: '' } }
    );

    // Delete the agency
    await agency.deleteOne();

    try {
      await deleteAgencyMedia(id);
    } catch (mediaError) {
      adminLogger.error('⚠️ Failed to delete media for removed agency:', mediaError);
    }

    res.json({ message: 'Agency deleted successfully and agents unassigned' });
  } catch (error: any) {
    adminLogger.error('Delete agency error:', error);
    res.status(500).json({ message: 'Error deleting agency' });
  }
};
