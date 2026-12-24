import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Agency from '../infrastructure/models/Agency';
import { User, IUser } from '../../users/models';
import { Subscription, Product } from '../../billing/models';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { agencyLogger } from '../../../infrastructure/logging/logger';
import { createNotificationWithPush } from '../../notifications';
import { syncAgentAttributesToAgency } from '../application/agencyAttributeSyncService';

// @desc    Join agency by invitation code
// @route   POST /api/agencies/join-by-code
// @access  Private
export const joinAgencyByInvitationCode = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { invitationCode, agencyId } = req.body;

    if (!invitationCode) {
      res.status(400).json({ message: 'Invitation code is required' });
      return;
    }

    const currentUser = req.user as IUser;
    const user = await User.findById(String(currentUser._id));

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Check if user is an agent
    if (user.role !== 'agent') {
      res.status(403).json({ message: 'Only agents can join agencies' });
      return;
    }

    // Check if user has an active Pro subscription
    const userTier = user.subscription?.tier;
    const userSubStatus = user.subscription?.status;
    const hasProSubscription =
      (userTier === 'pro' || userTier === 'agency_owner') &&
      (userSubStatus === 'active' || userSubStatus === 'trial');

    if (!hasProSubscription) {
      res.status(403).json({
        message: 'Pro subscription required to join an agency. Please upgrade your plan.',
      });
      return;
    }

    // Find agency by invitation code
    const agency = await Agency.findOne({ invitationCode: invitationCode.toUpperCase() });

    if (!agency) {
      res.status(404).json({ message: 'Invalid invitation code' });
      return;
    }

    // If agencyId is provided, validate that the invitation code matches the selected agency
    if (agencyId && String(agency._id) !== String(agencyId)) {
      res.status(400).json({
        message: `This invitation code does not belong to the selected agency. Please verify the code and try again.`
      });
      return;
    }

    // Check if agent is already in the agency
    if (agency.agents.some(id => id.toString() === String(user._id))) {
      res.status(400).json({ message: 'You are already a member of this agency' });
      return;
    }

    // If agent is already in another agency, remove them from the old one first
    if (user.agencyId && String(user.agencyId) !== String(agency._id)) {
      try {
        const oldAgency = await Agency.findById(user.agencyId);
        if (oldAgency) {
          // Remove agent from old agency's agents array
          oldAgency.agents = oldAgency.agents.filter(
            agentId => agentId.toString() !== String(user._id)
          );
          oldAgency.totalAgents = oldAgency.agents.length;
          await oldAgency.save();
          agencyLogger.info(`✅ Removed agent from old agency: ${oldAgency.name}`);
        }
      } catch (error) {
        agencyLogger.error('Error removing agent from old agency:', error);
        // Continue anyway - we still want to add them to the new agency
      }
    }

    // Get agent product limits from DB, fallback to defaults
    const agentProduct = await Product.findOne({ productId: 'agency_agent_yearly' }).lean();
    const agentListingsLimit = agentProduct?.listingsLimit ?? 30;

    // Determine subscription expiration from the agency's subscription
    const agencyExpiresAt = agency.subscription?.expiresAt ||
      new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

    // Add agent to new agency
    const userObjectId = user._id as unknown as mongoose.Types.ObjectId;
    agency.agents.push(userObjectId);
    agency.totalAgents = agency.agents.length;

    // Add to agentDetails for tracking
    if (!agency.agentDetails) {
      agency.agentDetails = [];
    }
    const existingAgentDetail = agency.agentDetails.find(
      ad => String(ad.userId) === String(user._id)
    );
    if (!existingAgentDetail) {
      agency.agentDetails.push({
        userId: user._id,
        joinedAt: new Date(),
        isActive: true,
      } as any);
    } else {
      existingAgentDetail.isActive = true;
      existingAgentDetail.leftAt = undefined;
    }

    // Update agency stats
    agency.stats.totalAgents = agency.agents.length;
    await agency.save();

    // Upgrade agent's subscription to agency_agent tier
    if (!user.subscription) {
      user.subscription = {
        tier: 'free',
        status: 'active',
        listingsLimit: 0,
        activeListingsCount: 0,
        privateSellerCount: 0,
        agentCount: 0,
        promotionCoupons: {
          monthly: 0,
          available: 0,
          used: 0,
          rollover: 0,
          lastRefresh: new Date(),
        },
        savedSearchesLimit: 1,
        totalPaid: 0,
      };
    }

    user.subscription.tier = 'agency_agent';
    user.subscription.status = 'active';
    user.subscription.listingsLimit = agentListingsLimit;
    user.subscription.expiresAt = agencyExpiresAt;
    // Initialize monthly listing tracking (30 per month, resets from subscription start)
    user.subscription.monthlyListingsCreated = 0;
    const nextReset = new Date();
    nextReset.setDate(nextReset.getDate() + 30);
    nextReset.setHours(0, 0, 0, 0);
    user.subscription.listingsMonthResetDate = nextReset;
    if (user.subscription.promotionCoupons) {
      user.subscription.promotionCoupons.monthly = 0; // Agency agents share the agency pool
    }

    // Associate user with agency
    if (!user.agency) {
      user.agency = {
        role: 'none',
      };
    }
    user.agency.agencyId = agency._id as any;
    user.agency.role = 'agent';
    user.agency.joinedAt = new Date();

    // Set top-level agency fields
    user.agencyName = agency.name;
    user.agencyId = agency._id as mongoose.Types.ObjectId;
    user.isSubscribed = true;
    user.subscriptionPlan = 'agency_agent_yearly';

    await user.save();

    // Create or update Subscription document for proper tracking
    const existingSubscription = await Subscription.findOne({ userId: user._id });
    const inviteToken = `invite_${agency._id}_${user._id}`;

    if (existingSubscription) {
      existingSubscription.productId = 'agency_agent_yearly';
      existingSubscription.store = 'agency_coupon';
      existingSubscription.purchaseToken = inviteToken;
      existingSubscription.status = 'active';
      existingSubscription.startDate = new Date();
      existingSubscription.renewalDate = agencyExpiresAt;
      existingSubscription.expirationDate = agencyExpiresAt;
      existingSubscription.autoRenewing = true;
      existingSubscription.price = 0;
      existingSubscription.currency = 'EUR';
      existingSubscription.isAcknowledged = true;
      existingSubscription.expiryReminderSent = false;
      await existingSubscription.save();
      agencyLogger.info(`✅ Updated Subscription document for user ${user._id} (invitation code join)`);
    } else {
      await Subscription.create({
        userId: user._id,
        productId: 'agency_agent_yearly',
        store: 'agency_coupon',
        purchaseToken: inviteToken,
        status: 'active',
        startDate: new Date(),
        renewalDate: agencyExpiresAt,
        expirationDate: agencyExpiresAt,
        autoRenewing: true,
        price: 0,
        currency: 'EUR',
        isAcknowledged: true,
      });
      agencyLogger.info(`✅ Created Subscription document for user ${user._id} (invitation code join)`);
    }

    // Also update the Agent document with both agency name and ID
    const Agent = mongoose.model('Agent');
    const updatedAgent = await Agent.findOneAndUpdate(
      { userId: user._id },
      {
        agencyName: agency.name,
        agencyId: agency._id,
      },
      { new: true }
    );

    agencyLogger.info(`✅ User ${user._id} joined agency ${agency.name} via invitation code with agency_agent subscription`);

    // Sync agent's attributes (languages, service areas, specializations, certifications) to agency
    const syncResult = await syncAgentAttributesToAgency(agency, user._id);
    if (syncResult.synced) {
      agencyLogger.info(`✅ Agent attributes synced to agency on invitation code join`);
    }

    // Send in-app notifications (non-blocking)
    try {
      // Notify agency owner: new agent joined
      await createNotificationWithPush({
        userId: agency.ownerId,
        type: 'agent_joined_agency',
        title: 'New Agent Joined',
        message: `${user.name || 'An agent'} has joined ${agency.name} using an invitation code.`,
        icon: 'user-plus',
        priority: 'normal',
        data: {
          agencyId: String(agency._id),
          agencySlug: agency.slug,
          agencyName: agency.name,
          agentName: user.name || 'Agent',
          agentEmail: user.email,
          totalAgents: agency.agents.length,
          actionUrl: `/agencies/${agency.slug || agency._id}`,
          actionLabel: 'View Agency',
        },
      });

      // Notify the joining agent: welcome to agency
      await createNotificationWithPush({
        userId: user._id,
        type: 'agency_join_welcome',
        title: `Welcome to ${agency.name}!`,
        message: `You have successfully joined ${agency.name}. You now have access to ${user.subscription.listingsLimit} listings.`,
        icon: 'building',
        priority: 'normal',
        data: {
          agencyId: String(agency._id),
          agencySlug: agency.slug,
          agencyName: agency.name,
          subscriptionTier: user.subscription.tier,
          listingsLimit: user.subscription.listingsLimit,
          actionUrl: `/agencies/${agency.slug || agency._id}`,
          actionLabel: 'View Agency',
        },
      });

      agencyLogger.info(`📨 In-app notifications sent for invitation code join`);
    } catch (notifError) {
      agencyLogger.error('Error sending in-app notifications:', notifError);
    }

    // Send email notifications (non-blocking)
    try {
      const { sendAgentJoinedAgencyEmail, sendAgencyNewMemberEmail } = await import('../../notifications');
      await sendAgentJoinedAgencyEmail({
        agentEmail: user.email,
        agentName: user.name || 'Agent',
        agencyName: agency.name,
        agencyId: String(agency._id),
        subscriptionTier: user.subscription?.tier || 'pro',
        listingsLimit: user.subscription?.listingsLimit || 50,
        expiresAt: user.subscription?.expiresAt || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      });

      const owner = await User.findById(agency.ownerId);
      if (owner) {
        await sendAgencyNewMemberEmail({
          ownerEmail: owner.email,
          ownerName: owner.name || 'Agency Owner',
          newAgentName: user.name || 'Agent',
          newAgentEmail: user.email,
          agencyName: agency.name,
          agencyId: String(agency._id),
          couponCode: '',
          totalAgents: agency.agents.length,
        });
      }
    } catch (emailError) {
      agencyLogger.error('Error sending join emails:', emailError);
    }

    // Return complete user and agency data
    res.json({
      message: `Successfully joined ${agency.name}!`,
      agency: {
        id: agency._id,
        name: agency.name,
        slug: agency.slug,
        city: agency.city,
        country: agency.country,
        totalAgents: agency.totalAgents,
        totalProperties: agency.totalProperties,
      },
      user: {
        _id: user._id,
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatarUrl: user.avatarUrl,
        city: user.city,
        country: user.country,
        agencyName: user.agencyName,
        agencyId: user.agencyId,
        licenseNumber: user.licenseNumber,
        agentId: user.agentId,
        isSubscribed: user.isSubscribed,
        subscriptionPlan: user.subscriptionPlan,
        listingsCount: user.listingsCount,
      },
      subscription: {
        tier: user.subscription.tier,
        status: user.subscription.status,
        listingsLimit: user.subscription.listingsLimit,
        expiresAt: user.subscription.expiresAt,
      },
      agent: updatedAgent,
    });
  } catch (error: any) {
    agencyLogger.error('Join agency by invitation code error:', error);
    res.status(500).json({ message: 'Error joining agency' });
  }
};

// @desc    Verify invitation code for an agency
// @route   POST /api/agencies/:id/verify-code
// @access  Private
export const verifyInvitationCode = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const { code } = req.body;

    if (!code) {
      res.status(400).json({ valid: false, message: 'Invitation code is required' });
      return;
    }

    // Find the agency by ID
    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ valid: false, message: 'Agency not found' });
      return;
    }

    // Compare the invitation codes (case-insensitive)
    const isValid = agency.invitationCode &&
                    agency.invitationCode.toUpperCase() === code.toUpperCase();

    if (isValid) {
      agencyLogger.info(`✅ Valid invitation code for agency: ${agency.name}`);
      res.json({ valid: true, message: 'Invitation code is valid' });
    } else {
      agencyLogger.info(`❌ Invalid invitation code for agency: ${agency.name}`);
      res.json({ valid: false, message: 'Invalid invitation code' });
    }
  } catch (error: any) {
    agencyLogger.error('Verify invitation code error:', error);
    res.status(500).json({ valid: false, message: 'Error verifying invitation code' });
  }
};

// @desc    Find agency by invitation code
// @route   POST /api/agencies/find-by-code
// @access  Private
export const findAgencyByInvitationCode = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { code } = req.body;

    if (!code) {
      res.status(400).json({ message: 'Invitation code is required' });
      return;
    }

    agencyLogger.info(`🔍 Looking up agency with invitation code: ${code.toUpperCase()}`);

    // Find agency by invitation code
    const agency = await Agency.findOne({ invitationCode: code.toUpperCase() })
      .populate('ownerId', 'name email');

    if (!agency) {
      agencyLogger.info(`❌ No agency found with invitation code: ${code.toUpperCase()}`);
      res.status(404).json({ message: 'Invalid invitation code. Please check and try again.' });
      return;
    }

    agencyLogger.info(`✅ Found agency: ${agency.name} (${agency._id})`);

    res.json({
      success: true,
      agency: {
        _id: agency._id,
        name: agency.name,
        description: agency.description,
        city: agency.city,
        country: agency.country,
        slug: agency.slug,
        logo: agency.logo,
        coverImage: agency.coverImage,
        totalAgents: agency.totalAgents || 0,
      }
    });
  } catch (error: any) {
    agencyLogger.error('Find agency by invitation code error:', error);
    res.status(500).json({ message: 'Error looking up agency' });
  }
};
