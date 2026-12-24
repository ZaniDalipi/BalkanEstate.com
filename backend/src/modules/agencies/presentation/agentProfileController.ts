import { Request, Response } from 'express';
import Agent from '../infrastructure/models/Agent';
import { User, IUser } from '../../users/models';
import Agency from '../infrastructure/models/Agency';
import { getSocketInstance } from '../../../infrastructure/realtime/socketInstance';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { revokeAgencyCouponSubscription, FREE_TIER_LIMITS } from '../../billing';
import { recalculateAgencyAttributes } from '../application/agencyAttributeSyncService';

// @desc    Update agent profile
// @route   PUT /api/agents/profile
// @access  Private
export const updateAgentProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;

    // Check if user is an agent
    if (currentUser.role !== 'agent') {
      res.status(403).json({ message: 'Only agents can update agent profile' });
      return;
    }

    const agent = await Agent.findOne({ userId: String(currentUser._id) });

    if (!agent) {
      res.status(404).json({ message: 'Agent profile not found' });
      return;
    }

    // Update allowed fields
    const {
      bio,
      specializations,
      yearsOfExperience,
      languages,
      serviceAreas,
      lat,
      lng,
      websiteUrl,
      facebookUrl,
      instagramUrl,
      linkedinUrl,
      officeAddress,
      officePhone,
    } = req.body;

    // Validation
    if (bio !== undefined && typeof bio === 'string' && bio.length > 5000) {
      res.status(400).json({ message: 'Bio must be under 5000 characters' });
      return;
    }

    if (yearsOfExperience !== undefined) {
      const years = Number(yearsOfExperience);
      if (isNaN(years) || years < 0 || years > 100) {
        res.status(400).json({ message: 'Years of experience must be between 0 and 100' });
        return;
      }
    }

    // Validate URL fields
    const urlFields: Record<string, string | undefined> = { websiteUrl, facebookUrl, instagramUrl, linkedinUrl };
    for (const [fieldName, value] of Object.entries(urlFields)) {
      if (value && typeof value === 'string' && value.trim()) {
        try {
          new URL(value);
        } catch {
          res.status(400).json({ message: `Invalid URL for ${fieldName}` });
          return;
        }
      }
    }

    // Validate coordinates
    if (lat !== undefined && lat !== null) {
      const latNum = Number(lat);
      if (isNaN(latNum) || latNum < -90 || latNum > 90) {
        res.status(400).json({ message: 'Latitude must be between -90 and 90' });
        return;
      }
    }
    if (lng !== undefined && lng !== null) {
      const lngNum = Number(lng);
      if (isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
        res.status(400).json({ message: 'Longitude must be between -180 and 180' });
        return;
      }
    }

    // Validate array fields
    const arrayFields: Record<string, string[] | undefined> = { specializations, languages, serviceAreas };
    for (const [fieldName, arr] of Object.entries(arrayFields)) {
      if (arr !== undefined) {
        if (!Array.isArray(arr)) {
          res.status(400).json({ message: `${fieldName} must be an array` });
          return;
        }
        if (arr.length > 50) {
          res.status(400).json({ message: `${fieldName} cannot have more than 50 items` });
          return;
        }
      }
    }

    // Apply validated fields
    if (bio !== undefined) agent.bio = bio;
    if (specializations !== undefined) agent.specializations = specializations;
    if (yearsOfExperience !== undefined) agent.yearsOfExperience = Number(yearsOfExperience);
    if (languages !== undefined) agent.languages = languages;
    if (serviceAreas !== undefined) agent.serviceAreas = serviceAreas;
    if (lat !== undefined) agent.lat = Number(lat);
    if (lng !== undefined) agent.lng = Number(lng);
    if (websiteUrl !== undefined) agent.websiteUrl = websiteUrl;
    if (facebookUrl !== undefined) agent.facebookUrl = facebookUrl;
    if (instagramUrl !== undefined) agent.instagramUrl = instagramUrl;
    if (linkedinUrl !== undefined) agent.linkedinUrl = linkedinUrl;
    if (officeAddress !== undefined) agent.officeAddress = officeAddress;
    if (officePhone !== undefined) agent.officePhone = officePhone;

    await agent.save();

    // Populate userId and agencyId so the response includes full user/agency data
    await agent.populate('userId', 'name email phone avatarUrl avatarOptions gender city country address');
    await agent.populate('agencyId', 'name logo coverGradient coverImage slug type');

    res.json({
      message: 'Agent profile updated successfully',
      agent,
    });
  } catch (error: any) {
    apiLogger.error('Update agent profile error:', error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e: any) => e.message);
      res.status(400).json({ message: messages.join('. ') });
    } else {
      res.status(500).json({ message: 'Error updating agent profile' });
    }
  }
};

// @desc    Update agent statistics (called internally)
// @route   Internal use only
export const updateAgentStats = async (
  userId: string,
  updates: {
    activeListings?: number;
    totalSales?: number;
    totalSalesValue?: number;
  }
): Promise<void> => {
  try {
    const agent = await Agent.findOne({ userId });

    if (!agent) {
      apiLogger.warn(`Agent not found for user ${userId}`);
      return;
    }

    if (updates.activeListings !== undefined) {
      agent.activeListings = updates.activeListings;
    }

    if (updates.totalSales !== undefined) {
      agent.totalSales += updates.totalSales;
    }

    if (updates.totalSalesValue !== undefined) {
      agent.totalSalesValue += updates.totalSalesValue;
    }

    await agent.save();
  } catch (error: any) {
    apiLogger.error('Update agent stats error:', error);
  }
};

// @desc    Leave agency
// @route   POST /api/agents/leave-agency
// @access  Private (agent only)
export const leaveAgency = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;

    // Check if user is an agent
    if (currentUser.role !== 'agent') {
      res.status(403).json({ message: 'Only agents can leave agencies' });
      return;
    }

    // Get user from database to ensure we have the latest data
    const user = await User.findById(String(currentUser._id));
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Check if agent is part of an agency
    if (!user.agencyId) {
      res.status(400).json({ message: 'You are not part of any agency' });
      return;
    }

    const agencyId = user.agencyId;
    const agencyName = user.agencyName;

    // Clear ALL agent's agency info and downgrade subscription in User model
    // This must happen directly (not rely on transaction) to guarantee cleanup
    user.agencyName = undefined;
    user.agencyId = undefined;
    user.isSubscribed = false;
    user.subscriptionPlan = undefined;

    // Clear nested agency object
    if (user.agency) {
      user.agency.agencyId = undefined;
      user.agency.role = 'none';
      user.agency.joinedAt = undefined;
      user.agency.couponCode = undefined;
    }

    // Downgrade subscription to free tier
    if (user.subscription) {
      user.subscription.tier = 'free' as any;
      user.subscription.status = 'expired' as any;
      user.subscription.listingsLimit = FREE_TIER_LIMITS.LISTINGS;
      user.subscription.savedSearchesLimit = FREE_TIER_LIMITS.SAVED_SEARCHES;
      user.subscription.expiresAt = undefined;
      if (user.subscription.promotionCoupons) {
        user.subscription.promotionCoupons.monthly = FREE_TIER_LIMITS.PROMOTION_COUPONS;
        user.subscription.promotionCoupons.available = FREE_TIER_LIMITS.PROMOTION_COUPONS;
        user.subscription.promotionCoupons.used = 0;
        user.subscription.promotionCoupons.rollover = 0;
      }
    }
    user.subscriptionStatus = 'expired';

    await user.save();
    apiLogger.info(`✅ Cleared all agency + subscription fields for leaving agent ${currentUser._id}`);

    // Update Agent model
    const agentProfile = await Agent.findOne({ userId: String(currentUser._id) });
    if (agentProfile) {
      agentProfile.agencyName = 'Independent Agent';
      agentProfile.agencyId = undefined;
      await agentProfile.save();
    }

    // Revoke Subscription document and free coupon (best-effort — user is already cleaned up above)
    let subscriptionRevoked = true;
    try {
      await revokeAgencyCouponSubscription(currentUser._id, agencyId);
      apiLogger.info(`✅ Subscription doc + coupon revoked for agent ${currentUser._id}`);
    } catch (revokeError: any) {
      apiLogger.error(`Failed to revoke subscription doc for agent ${currentUser._id}:`, revokeError);
      // Fallback: directly free the coupon even if Subscription doc revocation failed
      try {
        const fallbackAgency = await Agency.findById(agencyId);
        if (fallbackAgency?.agentCoupons) {
          const coupon = fallbackAgency.agentCoupons.find(
            (c: any) => c.usedBy && String(c.usedBy) === String(currentUser._id) && c.status === 'used'
          );
          if (coupon) {
            coupon.status = 'available';
            coupon.usedBy = undefined;
            coupon.usedAt = undefined;
            await fallbackAgency.save();
            apiLogger.info(`✅ Fallback: freed coupon ${coupon.code} for leaving agent ${currentUser._id}`);
          }
        }
      } catch (fallbackError: any) {
        apiLogger.error(`Fallback coupon freeing also failed for agent ${currentUser._id}:`, fallbackError);
      }
    }

    // Remove agent from agency's agents array and mark as inactive in agentDetails
    const agency = await Agency.findById(agencyId);
    if (agency) {
      agency.agents = agency.agents.filter(
        (id) => id.toString() !== String(currentUser._id)
      );
      agency.totalAgents = agency.agents.length;

      // Mark agent as inactive in agentDetails (preserve join history)
      if (agency.agentDetails) {
        const agentDetail = agency.agentDetails.find(
          (ad: any) => ad.userId.toString() === String(currentUser._id)
        );
        if (agentDetail) {
          agentDetail.isActive = false;
          agentDetail.leftAt = new Date();
        }
      }

      await agency.save();

      // Recalculate agency attributes (languages, serviceAreas, specializations, certifications)
      await recalculateAgencyAttributes(agency._id);

      // Emit socket event to notify agency members
      const io = getSocketInstance();
      if (io) {
        // Notify the agent who left (include subscription downgrade for real-time UI update)
        io.emit(`user-update-${String(currentUser._id)}`, {
          type: 'agency-left',
          message: `You have left ${agencyName}`,
          user: {
            id: String(user._id),
            agencyId: null,
            agencyName: 'Independent Agent',
          },
          subscriptionRevoked,
          ...(subscriptionRevoked ? {
            subscription: {
              tier: 'free',
              status: 'expired',
              listingsLimit: FREE_TIER_LIMITS.LISTINGS,
              savedSearchesLimit: FREE_TIER_LIMITS.SAVED_SEARCHES,
              promotionCoupons: {
                monthly: FREE_TIER_LIMITS.PROMOTION_COUPONS,
                available: FREE_TIER_LIMITS.PROMOTION_COUPONS,
                used: 0,
                rollover: 0,
              },
            },
          } : {}),
        });
        apiLogger.info(`✅ Socket event emitted to agent ${currentUser._id} for leaving agency`);

        // Notify all viewers of the agency page that a member has left
        io.emit(`agency-update-${String(agencyId)}`, {
          type: 'member-removed',
          agencyId: String(agencyId),
          agentId: String(currentUser._id),
          agentName: user.name,
        });
        apiLogger.info(`✅ Socket event emitted to agency ${agencyId} for member removal`);
      }
    }

    res.json({
      message: 'Successfully left the agency',
      subscriptionRevoked,
      user: {
        id: String(user._id),
        agencyId: null,
        agencyName: 'Independent Agent',
      },
      ...(subscriptionRevoked ? {
        subscription: {
          tier: 'free',
          status: 'expired',
          listingsLimit: FREE_TIER_LIMITS.LISTINGS,
          savedSearchesLimit: FREE_TIER_LIMITS.SAVED_SEARCHES,
          promotionCoupons: {
            monthly: FREE_TIER_LIMITS.PROMOTION_COUPONS,
            available: FREE_TIER_LIMITS.PROMOTION_COUPONS,
            used: 0,
            rollover: 0,
          },
        },
      } : {}),
    });
  } catch (error: any) {
    apiLogger.error('Leave agency error:', error);
    res.status(500).json({ message: 'Error leaving agency' });
  }
};
