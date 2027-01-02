import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Agency from '../infrastructure/models/Agency';
import { User, IUser } from '../../users/models';
import Agent from '../infrastructure/models/Agent';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { FREE_TIER_LIMITS, revokeAgencyCouponSubscription } from '../../billing';
import { agencyLogger } from '../../../infrastructure/logging/logger';
import { createNotificationWithPush } from '../../notifications';
import { syncAgentAttributesToAgency, recalculateAgencyAttributes } from '../application/agencyAttributeSyncService';
import { tellAccount, tellAgencyVisitors } from '../../../infrastructure/realtime/rooms';
import { isValidObjectId } from '../../../shared/utils/validateParams';
import { canRemoveMember } from '../../../shared/authorization';
import { approvePendingJoinRequest } from '../application/joinRequests';

// @desc    Add agent to agency
// @route   POST /api/agencies/:id/agents
// @access  Private
export const addAgentToAgency = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const { agentUserId } = req.body ?? {};
    if (!isValidObjectId(agentUserId)) {
      res.status(400).json({ message: 'A valid agentUserId is required' });
      return;
    }
    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Check ownership
    if (agency.ownerId.toString() !== String((req.user as IUser)._id)) {
      res.status(403).json({ message: 'Not authorized to modify this agency' });
      return;
    }

    // Check if agent user exists and has agent role
    const agentUser = await User.findById(agentUserId);
    if (!agentUser) {
      res.status(404).json({ message: 'Agent user not found' });
      return;
    }

    if (agentUser.role !== 'agent') {
      res.status(400).json({ message: 'User must have agent role' });
      return;
    }

    // Check if agent is already in the agency
    if (agency.agents.some(id => id.toString() === agentUserId)) {
      res.status(400).json({ message: 'Agent is already part of this agency' });
      return;
    }

    // An agent joins because they asked to: an owner cannot take over somebody's account.
    const request = await approvePendingJoinRequest(agentUserId, agency._id, (req.user as IUser)._id);
    if (!request) {
      res.status(403).json({ message: 'This agent has not asked to join your agency', code: 'JOIN_REQUEST_REQUIRED' });
      return;
    }

    // Add agent to agency
    agency.agents.push(agentUserId);
    agency.totalAgents = agency.agents.length;
    await agency.save();

    // Update agent's agency info
    agentUser.agencyName = agency.name;
    agentUser.agencyId = agency._id as mongoose.Types.ObjectId;
    await agentUser.save();

    // Sync agent's attributes (languages, service areas, specializations, certifications) to agency
    await syncAgentAttributesToAgency(agency, agentUserId);

    await agency.populate('agents', 'name email phone avatarUrl avatarOptions gender role agencyName');

    res.json({ agency });
  } catch (error: any) {
    agencyLogger.error('Add agent error:', error);
    res.status(500).json({ message: 'Error adding agent to agency' });
  }
};

// @desc    Remove agent from agency
// @route   DELETE /api/agencies/:id/agents/:agentId
// @access  Private
export const removeAgentFromAgency = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const agentId = getObjectIdParam(req, res, 'agentId');
    if (!agentId) return;

    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Check ownership
    if (agency.ownerId.toString() !== String((req.user as IUser)._id)) {
      res.status(403).json({ message: 'Not authorized to modify this agency' });
      return;
    }

    // Everything below downgrades the account's plan, so it has to be one of this agency's people.
    const removable = canRemoveMember(agency, agentId);
    if (removable.allowed === false) {
      res.status(400).json({ message: removable.reason, code: 'NOT_A_MEMBER' });
      return;
    }

    // Remove agent from agency, and from its admins: an admin who left must not keep the keys
    agency.agents = agency.agents.filter(
      id => id.toString() !== agentId
    );
    agency.admins = agency.admins?.filter((adminId) => String(adminId) !== agentId);
    agency.totalAgents = agency.agents.length;
    await agency.save();

    // Clear ALL agent's agency info and downgrade subscription in User model
    // This must happen directly (not rely on transaction) to guarantee cleanup
    const agentUser = await User.findById(agentId);
    if (agentUser) {
      // Clear top-level agency fields
      agentUser.agencyName = undefined;
      agentUser.agencyId = undefined;
      agentUser.isSubscribed = false;
      agentUser.subscriptionPlan = undefined;

      // Clear nested agency object
      if (agentUser.agency) {
        agentUser.agency.agencyId = undefined;
        agentUser.agency.role = 'none';
        agentUser.agency.joinedAt = undefined;
        agentUser.agency.couponCode = undefined;
      }

      // Downgrade subscription to free tier
      if (agentUser.subscription) {
        agentUser.subscription.tier = 'free' as any;
        agentUser.subscription.status = 'expired' as any;
        agentUser.subscription.listingsLimit = FREE_TIER_LIMITS.LISTINGS;
        agentUser.subscription.savedSearchesLimit = FREE_TIER_LIMITS.SAVED_SEARCHES;
        agentUser.subscription.expiresAt = undefined;
        if (agentUser.subscription.promotionCoupons) {
          agentUser.subscription.promotionCoupons.monthly = FREE_TIER_LIMITS.PROMOTION_COUPONS;
          agentUser.subscription.promotionCoupons.available = FREE_TIER_LIMITS.PROMOTION_COUPONS;
          agentUser.subscription.promotionCoupons.used = 0;
          agentUser.subscription.promotionCoupons.rollover = 0;
        }
      }
      agentUser.subscriptionStatus = 'expired';

      await agentUser.save();
      agencyLogger.info(`✅ Cleared all agency + subscription fields for removed agent ${agentId}`);
    }

    // Clear agent's agency info in Agent model
    const agentRecord = await Agent.findOne({ userId: agentId });
    if (agentRecord) {
      agentRecord.agencyName = 'Independent Agent';
      agentRecord.agencyId = undefined;
      await agentRecord.save();
    }

    // Revoke Subscription document and free coupon (best-effort — user is already cleaned up above)
    let subscriptionRevoked = false;
    try {
      const revokeResult = await revokeAgencyCouponSubscription(agentId, id);
      subscriptionRevoked = revokeResult.revoked;
      if (subscriptionRevoked) {
        agencyLogger.info(`✅ Subscription doc + coupon revoked for removed agent ${agentId}`);
      }
    } catch (revokeError: any) {
      agencyLogger.error(`Failed to revoke subscription doc for removed agent ${agentId}:`, revokeError);
      // Fallback: directly free the coupon even if Subscription doc revocation failed
      try {
        const freshAgency = await Agency.findById(id);
        if (freshAgency?.agentCoupons) {
          const coupon = freshAgency.agentCoupons.find(
            (c: any) => c.usedBy && String(c.usedBy) === String(agentId) && c.status === 'used'
          );
          if (coupon) {
            coupon.status = 'available';
            coupon.usedBy = undefined;
            coupon.usedAt = undefined;
            await freshAgency.save();
            agencyLogger.info(`✅ Fallback: freed coupon ${coupon.code} for removed agent ${agentId}`);
          }
        }
      } catch (fallbackError: any) {
        agencyLogger.error(`Fallback coupon freeing also failed for agent ${agentId}:`, fallbackError);
      }
    }
    // User cleanup already done above, so mark as revoked for socket event
    subscriptionRevoked = true;

    // Recalculate agency attributes after agent removal
    await recalculateAgencyAttributes(id);

    // Emit real-time update to the removed agent's frontend
    tellAccount(agentId, {
      type: 'agency-left',
      message: `You have been removed from ${agency.name}.`,
      user: {
        id: String(agentId),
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

    // Notify the agency dashboard in real-time (coupon freed, agent list changed)
    tellAgencyVisitors(agency._id, {
      type: 'member-removed',
      agentId: String(agentId),
      agentName: agentUser?.name || 'Agent',
      totalAgents: agency.agents.length,
    });

    // Notify the removed agent
    if (agentUser) {
      createNotificationWithPush({
        userId: agentUser._id,
        type: 'agent_left_agency',
        title: 'Removed from Agency',
        message: `You have been removed from ${agency.name}.${subscriptionRevoked ? ' Your agency-provided Pro plan has been canceled.' : ''}`,
        icon: 'user-minus',
        priority: 'high',
        data: {
          agencyId: String(agency._id),
          agencyName: agency.name,
          subscriptionRevoked,
        },
      }).catch(err => agencyLogger.error('Failed to create removal notification:', err));
    }

    res.json({ message: 'Agent removed from agency successfully', subscriptionRevoked });
  } catch (error: any) {
    agencyLogger.error('Remove agent error:', error);
    res.status(500).json({ message: 'Error removing agent from agency' });
  }
};

// @desc    Add admin to agency
// @route   POST /api/agencies/:id/admins
// @access  Private (Owner only)
export const addAgencyAdmin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const { userId } = req.body;
    const currentUser = req.user as IUser;

    if (!userId) {
      res.status(400).json({ message: 'User ID is required' });
      return;
    }

    // Find the agency
    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Check if current user is the owner
    if (String(agency.ownerId) !== String(currentUser._id)) {
      res.status(403).json({ message: 'Only the agency owner can add admins' });
      return;
    }

    // Check if user is already an admin
    if (agency.admins && agency.admins.some(adminId => String(adminId) === String(userId))) {
      res.status(400).json({ message: 'User is already an admin' });
      return;
    }

    // Check if user is an agent in this agency
    if (!agency.agents.some(agentId => String(agentId) === String(userId))) {
      res.status(400).json({ message: 'User must be an agent in this agency to become an admin' });
      return;
    }

    // Add user to admins array
    if (!agency.admins) {
      agency.admins = [];
    }
    agency.admins.push(userId as unknown as mongoose.Types.ObjectId);
    await agency.save();

    agencyLogger.info(`✅ Added admin to agency: ${agency.name}`);
    res.json({ message: 'Admin added successfully', agency });
  } catch (error: any) {
    agencyLogger.error('Add agency admin error:', error);
    res.status(500).json({ message: 'Error adding admin' });
  }
};

// @desc    Remove admin from agency
// @route   DELETE /api/agencies/:id/admins/:userId
// @access  Private (Owner only)
export const removeAgencyAdmin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const userId = getObjectIdParam(req, res, 'userId');
    if (!userId) return;
    const currentUser = req.user as IUser;

    // Find the agency
    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Check if current user is the owner
    if (String(agency.ownerId) !== String(currentUser._id)) {
      res.status(403).json({ message: 'Only the agency owner can remove admins' });
      return;
    }

    // Check if user is an admin
    if (!agency.admins || !agency.admins.some(adminId => String(adminId) === String(userId))) {
      res.status(400).json({ message: 'User is not an admin' });
      return;
    }

    // Remove user from admins array
    agency.admins = agency.admins.filter(adminId => String(adminId) !== String(userId));
    await agency.save();

    agencyLogger.info(`✅ Removed admin from agency: ${agency.name}`);
    res.json({ message: 'Admin removed successfully', agency });
  } catch (error: any) {
    agencyLogger.error('Remove agency admin error:', error);
    res.status(500).json({ message: 'Error removing admin' });
  }
};

// @desc    Leave agency (agent can leave their own agency)
// @route   POST /api/agencies/leave
// @access  Private
export const leaveAgency = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;
    const user = await User.findById(String(currentUser._id));

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Check if user has an agency
    if (!user.agencyId) {
      res.status(400).json({ message: 'You are not part of any agency' });
      return;
    }

    // Find the agency
    const agency = await Agency.findById(user.agencyId);

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Prevent owner from leaving their own agency
    if (String(agency.ownerId) === String(user._id)) {
      res.status(403).json({
        message: 'Agency owners cannot leave their own agency. Please transfer ownership or delete the agency first.'
      });
      return;
    }

    const agencyName = agency.name;

    // Remove agent from agency's agents array
    agency.agents = agency.agents.filter(
      id => id.toString() !== String(user._id)
    );
    agency.totalAgents = agency.agents.length;

    // Also remove from admins array if they are an admin
    if (agency.admins && agency.admins.some(id => String(id) === String(user._id))) {
      agency.admins = agency.admins.filter(
        id => String(id) !== String(user._id)
      );
      agencyLogger.info(`✅ Removed user from admins of agency: ${agencyName}`);
    }

    await agency.save();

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
    agencyLogger.info(`✅ Cleared all agency + subscription fields for leaving agent ${user._id}`);

    // Clear agent's agency info in Agent model
    const agentRecord = await Agent.findOne({ userId: user._id });
    if (agentRecord) {
      agentRecord.agencyName = 'Independent Agent';
      agentRecord.agencyId = undefined;
      await agentRecord.save();
      agencyLogger.info(`✅ Updated agent profile to Independent Agent`);
    }

    // Revoke Subscription document and free coupon (best-effort — user is already cleaned up above)
    let subscriptionRevoked = true;
    try {
      await revokeAgencyCouponSubscription(user._id, agency._id);
      agencyLogger.info(`✅ Subscription doc + coupon revoked for agent ${user._id} leaving ${agencyName}`);
    } catch (revokeError: any) {
      agencyLogger.error(`Failed to revoke subscription doc for agent ${user._id}:`, revokeError);
      // Fallback: directly free the coupon even if Subscription doc revocation failed
      try {
        const freshAgency = await Agency.findById(agency._id);
        if (freshAgency?.agentCoupons) {
          const coupon = freshAgency.agentCoupons.find(
            (c: any) => c.usedBy && String(c.usedBy) === String(user._id) && c.status === 'used'
          );
          if (coupon) {
            coupon.status = 'available';
            coupon.usedBy = undefined;
            coupon.usedAt = undefined;
            await freshAgency.save();
            agencyLogger.info(`✅ Fallback: freed coupon ${coupon.code} for leaving agent ${user._id}`);
          }
        }
      } catch (fallbackError: any) {
        agencyLogger.error(`Fallback coupon freeing also failed for agent ${user._id}:`, fallbackError);
      }
    }

    agencyLogger.info(`✅ User ${user._id} left agency: ${agencyName}`);

    // Recalculate agency attributes after agent departure
    await recalculateAgencyAttributes(agency._id);

    // Notify agency dashboard in real-time (agent list + coupon status changed)
    tellAgencyVisitors(agency._id, {
      type: 'member-removed',
      agentId: String(user._id),
      agentName: user.name || 'Agent',
      totalAgents: agency.agents.length,
    });

    // Notify agency owner that an agent left
    createNotificationWithPush({
      userId: agency.ownerId,
      type: 'agent_left_agency',
      title: 'Agent Left Agency',
      message: `${user.name || 'An agent'} has left ${agencyName}.${subscriptionRevoked ? ' Their agency-provided Pro plan has been revoked.' : ''}`,
      icon: 'user-minus',
      priority: 'normal',
      data: {
        agencyId: String(agency._id),
        agencySlug: agency.slug,
        agencyName: agencyName,
        agentName: user.name || 'Agent',
        agentEmail: user.email,
        totalAgents: agency.agents.length,
        subscriptionRevoked,
        actionUrl: `/agency/${agency.slug || agency._id}`,
        actionLabel: 'View Agency',
      },
    }).catch(err => agencyLogger.error('Failed to create leave notification:', err));

    res.json({
      message: `Successfully left ${agencyName}`,
      subscriptionRevoked,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        agencyId: user.agencyId,
        agencyName: user.agencyName,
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
    agencyLogger.error('Leave agency error:', error);
    res.status(500).json({ message: 'Error leaving agency' });
  }
};
