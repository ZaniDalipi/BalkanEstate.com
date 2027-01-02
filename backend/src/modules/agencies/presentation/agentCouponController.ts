import { Request, Response } from 'express';
import Agency from '../infrastructure/models/Agency';
import { User, IUser } from '../../users/models';
import { Subscription, Product } from '../../billing/models';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { ENTERPRISE_TIER_LIMITS } from '../../billing';
import { agencyLogger } from '../../../infrastructure/logging/logger';
import { createNotificationWithPush } from '../../notifications';
import { tellAgencyVisitors } from '../../../infrastructure/realtime/rooms';
import { countUnknownCode, refuseGuessers } from '../../../infrastructure/security/guessGuard';
import { claimAgentCoupon, leaveOtherAgencies, releaseAgentCoupon, requireJoinable } from '../application/joinAgency';
import { AppError, answerAppError } from '../../../shared/http/coded';

// @desc    Generate agent coupon codes (5 yearly Pro subscriptions)
// @route   POST /api/agencies/:id/coupons/generate
// @access  Private (Agency owner only)
export const generateAgentCoupons = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const agency = await Agency.findById(id);
    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Check if user is the agency owner
    if (String(agency.ownerId) !== String(currentUser._id)) {
      res.status(403).json({
        message: 'Only agency owner can generate coupon codes',
        code: 'OWNER_ONLY'
      });
      return;
    }

    // Check if agency subscription is active
    if (!agency.isSubscriptionActive()) {
      res.status(403).json({
        message: 'Agency subscription must be active to generate coupons',
        code: 'SUBSCRIPTION_INACTIVE',
        subscriptionStatus: agency.subscription.status,
        expiresAt: agency.subscription.expiresAt,
      });
      return;
    }

    // Fetch the enterprise product to get the max coupons limit dynamically
    const enterpriseProduct = await Product.findOne({ productId: 'agency_yearly' }).lean();
    const maxAgentCoupons: number = enterpriseProduct?.agentCoupons ?? ENTERPRISE_TIER_LIMITS.TEAM_MEMBERS;

    const availableCoupons = (agency.agentCoupons ?? []).filter(c => c.status === 'available').length;

    if (availableCoupons >= maxAgentCoupons) {
      res.status(400).json({
        message: `Maximum of ${maxAgentCoupons} agent coupons can be active at once. Revoke or wait for coupons to be used.`,
        code: 'MAX_COUPONS_REACHED',
        currentCoupons: availableCoupons,
        maxAllowed: maxAgentCoupons,
      });
      return;
    }

    const couponsToGenerate = maxAgentCoupons - availableCoupons;

    // Expiry aligned with agency subscription if available, otherwise 1 year
    const agencyExpiry = agency.subscription?.expiresAt;
    const couponExpiry = agencyExpiry && new Date(agencyExpiry) > new Date()
      ? new Date(agencyExpiry)
      : new Date(new Date().setFullYear(new Date().getFullYear() + 1));

    const newCoupons = [];
    for (let i = 0; i < couponsToGenerate; i++) {
      const code = agency.generateCouponCode();
      if (!code || !/^[A-Z0-9]{2,6}-[A-Z0-9]{8}$/.test(code)) {
        agencyLogger.error(`Invalid coupon code generated for agency ${agency.name}: "${code}"`);
        continue;
      }

      agency.agentCoupons.push({
        code,
        generatedAt: new Date(),
        expiresAt: couponExpiry,
        status: 'available',
      } as any);

      newCoupons.push({ code, expiresAt: couponExpiry });
    }

    if (newCoupons.length === 0) {
      res.status(500).json({
        message: 'Failed to generate valid coupon codes',
        code: 'GENERATION_FAILED',
      });
      return;
    }

    await agency.save();

    agencyLogger.info(`✅ Generated ${couponsToGenerate} agent coupons for agency ${agency.name}`);

    res.status(200).json({
      message: `Successfully generated ${couponsToGenerate} agent coupon codes`,
      coupons: newCoupons,
      totalAvailable: agency.agentCoupons.filter(c => c.status === 'available').length,
    });
  } catch (error: any) {
    agencyLogger.error('Generate agent coupons error:', error);
    res.status(500).json({
      message: 'Error generating coupons',
    });
  }
};

// @desc    Redeem agent coupon code (get yearly Pro subscription)
// @route   POST /api/agencies/coupons/redeem
// @access  Private
export const redeemAgentCoupon = async (
  req: Request,
  res: Response
): Promise<void> => {
  let claimed: { agencyId: unknown; code: string; userId: string } | null = null;
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;

    // Normalize and type-validate the coupon code
    const rawCode = req.body.couponCode;
    if (!rawCode || typeof rawCode !== 'string') {
      res.status(400).json({
        message: 'Coupon code is required',
        code: 'MISSING_COUPON_CODE',
      });
      return;
    }
    const couponCode = rawCode.trim().toUpperCase();
    if (!couponCode) {
      res.status(400).json({
        message: 'Coupon code cannot be empty',
        code: 'MISSING_COUPON_CODE',
      });
      return;
    }

    // Validate format before hitting the DB: agency-prefix + 8 alphanumeric chars
    const COUPON_FORMAT = /^[A-Z0-9]{2,6}-[A-Z0-9]{8}$/;
    if (!COUPON_FORMAT.test(couponCode)) {
      res.status(400).json({
        message: 'Invalid coupon code format',
        code: 'INVALID_COUPON_FORMAT',
      });
      return;
    }

    // Find agency with this coupon code
    await refuseGuessers(String(currentUser._id));
    const found = await Agency.findOne({
      'agentCoupons.code': couponCode,
    });

    if (!found) {
      await countUnknownCode(String(currentUser._id));
      res.status(404).json({
        message: 'Invalid coupon code',
        code: 'INVALID_COUPON',
      });
      return;
    }

    // Find the specific coupon (null-safe array access)
    const coupon = found.agentCoupons?.find(c => c.code === couponCode);
    if (!coupon) {
      res.status(404).json({
        message: 'Coupon not found',
        code: 'COUPON_NOT_FOUND',
      });
      return;
    }

    // Check coupon status
    if (coupon.status === 'used') {
      res.status(400).json({
        message: 'This coupon has already been used',
        code: 'COUPON_ALREADY_USED',
        usedAt: coupon.usedAt,
      });
      return;
    }

    // Validate expiration date is parseable before comparing
    const expiryDate = new Date(coupon.expiresAt);
    if (isNaN(expiryDate.getTime())) {
      agencyLogger.error(`Coupon ${couponCode} has invalid expiresAt value: ${coupon.expiresAt}`);
      res.status(500).json({
        message: 'Coupon has an invalid expiration date',
        code: 'INVALID_COUPON_DATA',
      });
      return;
    }
    if (coupon.status === 'expired' || expiryDate < new Date()) {
      coupon.status = 'expired';
      await found.save();
      res.status(400).json({
        message: 'This coupon has expired',
        code: 'COUPON_EXPIRED',
        expiresAt: coupon.expiresAt,
      });
      return;
    }

    await requireJoinable(found, String(currentUser._id));

    const [user, agentProduct] = await Promise.all([
      User.findById(currentUser._id),
      Product.findOne({ productId: 'agency_agent_yearly' }).lean(),
    ]);
    if (!user) {
      res.status(404).json({ message: 'User not found', code: 'USER_NOT_FOUND' });
      return;
    }

    // Taken first, in one step: two people with the same code cannot both get in
    if (!(await claimAgentCoupon(found._id, couponCode, String(user._id)))) {
      res.status(400).json({ message: 'This coupon has already been used', code: 'COUPON_ALREADY_USED' });
      return;
    }
    claimed = { agencyId: found._id, code: couponCode, userId: String(user._id) };
    await leaveOtherAgencies(String(user._id), found._id);
    const agency = await Agency.findById(found._id);
    if (!agency) throw AppError.notFound('Agency not found');

    // Dynamic limits from DB product, fallback to constants
    const agentListingsLimit = agentProduct?.listingsLimit ?? 30;

    // Initialize subscription if doesn't exist
    if (!user.subscription) {
      user.subscription = {
        tier: 'free',
        status: 'active',
        listingsLimit: agentListingsLimit,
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

    // Create or update Subscription document FIRST — if this fails (e.g. duplicate
    // key) we haven't mutated user/agency yet, so state stays consistent.
    // The plan ends with the agency's own, never later
    const subscriptionExpiresAt = new Date(Math.min(expiryDate.getTime(), new Date(agency.subscription.expiresAt).getTime()));
    const uniqueToken = `${couponCode}_${user._id}`;

    try {
      const existingSubscription = await Subscription.findOne({ userId: user._id });

      if (existingSubscription) {
        existingSubscription.productId = 'agency_agent_yearly';
        existingSubscription.store = 'agency_coupon';
        existingSubscription.purchaseToken = uniqueToken;
        existingSubscription.transactionId = uniqueToken;
        existingSubscription.status = 'active';
        existingSubscription.startDate = new Date();
        existingSubscription.renewalDate = subscriptionExpiresAt;
        existingSubscription.expirationDate = subscriptionExpiresAt;
        existingSubscription.autoRenewing = true;
        existingSubscription.price = 0;
        existingSubscription.currency = 'EUR';
        existingSubscription.isAcknowledged = true;
        existingSubscription.expiryReminderSent = false;
        await existingSubscription.save();
        agencyLogger.info(`✅ Updated Subscription document for user ${user._id}`);
      } else {
        await Subscription.create({
          userId: user._id,
          productId: 'agency_agent_yearly',
          store: 'agency_coupon',
          purchaseToken: uniqueToken,
          transactionId: uniqueToken,
          status: 'active',
          startDate: new Date(),
          renewalDate: subscriptionExpiresAt,
          expirationDate: subscriptionExpiresAt,
          autoRenewing: true,
          price: 0,
          currency: 'EUR',
          isAcknowledged: true,
        });
        agencyLogger.info(`✅ Created Subscription document for user ${user._id}`);
      }
    } catch (subError: any) {
      // Duplicate key (code 11000) means the subscription already exists for this
      // user+coupon combo — log and continue rather than failing the redemption.
      if (subError.code === 11000) {
        agencyLogger.warn(
          `Duplicate subscription key for user ${user._id} / coupon ${couponCode}, ` +
          `falling back to findOneAndUpdate`
        );
        await Subscription.findOneAndUpdate(
          { userId: user._id },
          {
            $set: {
              productId: 'agency_agent_yearly',
              store: 'agency_coupon',
              purchaseToken: uniqueToken,
              transactionId: uniqueToken,
              status: 'active',
              startDate: new Date(),
              renewalDate: subscriptionExpiresAt,
              expirationDate: subscriptionExpiresAt,
              autoRenewing: true,
              price: 0,
              currency: 'EUR',
              isAcknowledged: true,
              expiryReminderSent: false,
            },
          },
          { upsert: true }
        );
      } else {
        throw subError;
      }
    }

    // Upgrade user to agency_agent tier — all limits come from DB product
    user.subscription.tier = 'agency_agent';
    user.subscription.status = 'active';
    user.subscription.listingsLimit = agentListingsLimit;
    // Initialize monthly listing tracking (30 per month, resets from subscription start)
    user.subscription.monthlyListingsCreated = 0;
    const couponNextReset = new Date();
    couponNextReset.setDate(couponNextReset.getDate() + 30);
    couponNextReset.setHours(0, 0, 0, 0);
    user.subscription.listingsMonthResetDate = couponNextReset;
    if (user.subscription.promotionCoupons) {
      user.subscription.promotionCoupons.monthly = 0; // Agency agents share the agency pool
    }
    user.subscription.expiresAt = subscriptionExpiresAt;

    // Associate user with agency
    if (!user.agency) {
      user.agency = {
        role: 'none',
      };
    }
    user.agency.agencyId = agency._id as any;
    user.agency.role = 'agent';
    user.agency.joinedAt = new Date();
    user.agency.couponCode = couponCode;

    // Set top-level agency fields for UI compatibility
    user.agencyId = agency._id as any;
    user.agencyName = agency.name;
    user.isSubscribed = true;
    user.subscriptionPlan = 'agency_agent_yearly';

    await user.save();

    // Add user to agency's agents array if not already there
    if (!agency.agents.some(id => String(id) === String(user._id))) {
      agency.agents.push(user._id as any);
    }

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
        couponCode,
      } as any);
    } else {
      existingAgentDetail.isActive = true;
      existingAgentDetail.couponCode = couponCode;
      existingAgentDetail.leftAt = undefined;
    }

    // Update stats
    agency.stats.totalAgents = agency.agents.length;
    agency.totalAgents = agency.agents.length;

    await agency.save();
    claimed = null;

    // Also update the Agent record if it exists
    const Agent = (await import('../infrastructure/models/Agent')).default;
    const agentRecord = await Agent.findOne({ userId: user._id });
    if (agentRecord) {
      agentRecord.agencyId = agency._id as any;
      agentRecord.agencyName = agency.name;
      await agentRecord.save();
      agencyLogger.info(`✅ Updated Agent record for user ${user._id} with agency: ${agency.name}`);
    }

    agencyLogger.info(`✅ User ${user._id} redeemed agent coupon for agency ${agency.name}`);

    // Notify all viewers of the agency page so the new agent appears in real-time
    try {
      tellAgencyVisitors(agency._id, {
        type: 'member-added',
        agentId: String(user._id),
        agentName: user.name,
      });
    } catch {
      // Socket not available — non-critical
    }

    // Send email notifications (non-blocking)
    try {
      // Notify agency owner: agent redeemed coupon
      await createNotificationWithPush({
        userId: agency.ownerId,
        type: 'agency_coupon_redeemed',
        title: 'Agent Coupon Redeemed',
        message: `${user.name || 'An agent'} has joined ${agency.name} using coupon ${couponCode}.`,
        icon: 'ticket',
        priority: 'normal',
        data: {
          agencyId: String(agency._id),
          agencySlug: agency.slug,
          agencyName: agency.name,
          agentName: user.name || 'Agent',
          agentEmail: user.email,
          couponCode,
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
        message: `You have successfully joined ${agency.name} with a Pro subscription. You now have access to ${user.subscription.listingsLimit} listings.`,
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

      agencyLogger.info(`📨 In-app notifications sent for coupon redemption`);
    } catch (notifError) {
      // Don't fail the redemption if notifications fail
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
          couponCode: couponCode || '',
          totalAgents: agency.agents.length,
        });
      }
    } catch (emailError) {
      agencyLogger.error('Error sending coupon join emails:', emailError);
    }

    res.status(200).json({
      message: `Successfully joined ${agency.name} with yearly Pro subscription!`,
      subscription: {
        tier: user.subscription.tier,
        status: user.subscription.status,
        listingsLimit: user.subscription.listingsLimit,
        expiresAt: user.subscription.expiresAt,
      },
      agency: {
        id: agency._id,
        name: agency.name,
        role: user.agency.role,
      },
    });
  } catch (error: any) {
    if (claimed) await releaseAgentCoupon(claimed.agencyId, claimed.code, claimed.userId).catch(() => undefined);
    if (answerAppError(error, res)) return;
    agencyLogger.error('Redeem agent coupon error:', error);

    if (error.code === 11000) {
      res.status(409).json({
        message: 'A subscription already exists for this account. Please contact support.',
        code: 'DUPLICATE_SUBSCRIPTION',
      });
    } else if (error.name === 'ValidationError') {
      res.status(400).json({
        message: 'Invalid subscription data',
        code: 'VALIDATION_ERROR',
      });
    } else {
      res.status(500).json({
        message: 'Error redeeming coupon',
      });
    }
  }
};
