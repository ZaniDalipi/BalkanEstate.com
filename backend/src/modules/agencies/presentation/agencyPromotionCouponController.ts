import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Agency from '../infrastructure/models/Agency';
import { User, IUser } from '../../users/models';
import { Product, PromotionCoupon } from '../../billing/models';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { ENTERPRISE_TIER_LIMITS, generateProSubscriptionCoupons } from '../../billing';
import { agencyLogger } from '../../../infrastructure/logging/logger';

// @desc    Get agency coupon status (agent coupons + promotion coupons)
// @route   GET /api/agencies/:id/coupons
// @access  Private (Agency owner and agents)
export const getAgencyCoupons = async (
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

    // Check if user is owner or agent of this agency
    const isOwner = String(agency.ownerId) === String(currentUser._id);
    const isAgent = agency.agents.some(id => String(id) === String(currentUser._id));

    if (!isOwner && !isAgent) {
      res.status(403).json({
        message: 'Access denied. Only agency owner and agents can view coupons.',
        code: 'ACCESS_DENIED'
      });
      return;
    }

    // Refresh promotion coupons if needed
    agency.refreshPromotionCoupons();
    await agency.save();

    // Get agent coupons (only show to owner) with user details for used coupons
    let agentCoupons = null;
    if (isOwner) {
      // Get user IDs from used coupons
      const usedByIds = agency.agentCoupons
        .filter(c => c.status === 'used' && c.usedBy)
        .map(c => c.usedBy);

      // Fetch user details for those who used coupons
      const usersMap = new Map();
      if (usedByIds.length > 0) {
        const users = await User.find({ _id: { $in: usedByIds } }).select('name email');
        users.forEach(user => {
          usersMap.set(String(user._id), { name: user.name, email: user.email });
        });
      }

      agentCoupons = agency.agentCoupons.map(c => ({
        code: c.code,
        status: c.status,
        generatedAt: c.generatedAt,
        expiresAt: c.expiresAt,
        usedBy: c.usedBy ? usersMap.get(String(c.usedBy)) : null,
        usedAt: c.usedAt,
      }));
    }

    // Fetch actual promotion coupon codes for the agency owner
    // These are visible to all agency members (owner + agents)
    const ownerId = String(agency.ownerId);
    let promotionCouponCodes: Array<{
      code: string;
      tier: string;
      status: string;
      validFrom: Date;
      validUntil: Date;
      used: boolean;
      usedAt?: Date;
      usedBy?: { name: string; email: string } | null;
    }> = [];

    try {
      // Self-heal: if the monthly pool reports available coupons but the
      // matching code documents are missing (older ones expired and were
      // filtered out), generate fresh codes so the displayed list always
      // reflects the current available allocation — the newest codes.
      const ownerObjId = new mongoose.Types.ObjectId(ownerId);
      const poolAvailable = agency.promotionCoupons?.available ?? 0;
      if (agency.isSubscriptionActive() && poolAvailable > 0) {
        const availableDocs = await PromotionCoupon.countDocuments({
          generatedForUserId: ownerObjId,
          status: { $ne: 'expired' },
          validUntil: { $gte: new Date() },
          currentTotalUses: { $lt: 1 },
        });

        const gap = poolAvailable - availableDocs;
        if (gap > 0) {
          const agencyProduct =
            (await Product.findOne({ productId: 'agency_yearly' }).lean()) ??
            (await Product.findOne({ productId: 'seller_enterprise_yearly' }).lean());

          // Distribute the gap across tiers (highlight → premium → featured),
          // using the agency product breakdown as the per-tier cap.
          let remaining = gap;
          const takeHighlight = Math.min(agencyProduct?.highlightedCoupons ?? ENTERPRISE_TIER_LIMITS.HIGHLIGHTED_COUPONS, remaining);
          remaining -= takeHighlight;
          const takePremium = Math.min(agencyProduct?.premiumCoupons ?? ENTERPRISE_TIER_LIMITS.PREMIUM_COUPONS, remaining);
          remaining -= takePremium;
          // Any leftover (breakdown smaller than the gap) goes to featured.
          const takeFeatured = remaining;

          const now = new Date();
          const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));
          await generateProSubscriptionCoupons(
            ownerId,
            takeHighlight,
            takePremium,
            takeFeatured,
            monthEnd,
            14, // Agency coupons expire in 2 weeks
          );
        }
      }

      const coupons = await PromotionCoupon.find({
        $or: [
          { generatedForUserId: new mongoose.Types.ObjectId(ownerId) },
          { notes: { $regex: `userId:${ownerId}`, $options: 'i' } },
        ],
      }).sort({ createdAt: -1 }).limit(50);

      // Collect user IDs from usage history for name lookup
      const couponUserIds = new Set<string>();
      for (const c of coupons) {
        for (const usage of c.usageHistory || []) {
          couponUserIds.add(String(usage.userId));
        }
      }
      const couponUsersMap = new Map<string, { name: string; email: string }>();
      if (couponUserIds.size > 0) {
        const couponUsers = await User.find({ _id: { $in: Array.from(couponUserIds) } }).select('name email');
        couponUsers.forEach(u => couponUsersMap.set(String(u._id), { name: u.name, email: u.email }));
      }

      promotionCouponCodes = coupons
        .map(c => {
          const isUsed = c.currentTotalUses > 0 || (c.maxTotalUses && c.currentTotalUses >= c.maxTotalUses);
          const isExpired = c.status === 'expired' || new Date(c.validUntil) < new Date();
          const lastUsage = c.usageHistory?.[c.usageHistory.length - 1];

          return {
            code: c.code,
            tier: c.applicableTiers?.[0] || 'featured',
            status: (isUsed ? 'used' : isExpired ? 'expired' : 'available') as string,
            validFrom: c.validFrom,
            validUntil: c.validUntil,
            used: !!isUsed,
            usedAt: lastUsage?.usedAt,
            usedBy: lastUsage?.userId ? couponUsersMap.get(String(lastUsage.userId)) || null : null,
          };
        })
        // Once coupons expire, replace them with the newest ones: hide expired codes
        // so only the latest active (available/used) codes are shown.
        .filter(c => c.status !== 'expired');
    } catch (err) {
      agencyLogger.error('Error fetching promotion coupon codes:', err);
    }

    res.status(200).json({
      subscription: {
        status: agency.subscription.status,
        expiresAt: agency.subscription.expiresAt,
        isActive: agency.isSubscriptionActive(),
      },
      agentCoupons: agentCoupons ? {
        coupons: agentCoupons,
        available: agentCoupons.filter(c => c.status === 'available').length,
        used: agentCoupons.filter(c => c.status === 'used').length,
        expired: agentCoupons.filter(c => c.status === 'expired').length,
        canGenerateMore: agency.canGenerateMoreCoupons(),
      } : null,
      promotionCoupons: {
        monthly: agency.promotionCoupons.monthly,
        available: agency.promotionCoupons.available,
        used: agency.promotionCoupons.used,
        lastRefresh: agency.promotionCoupons.lastRefresh,
        codes: promotionCouponCodes,
      },
    });
  } catch (error: any) {
    agencyLogger.error('Get agency coupons error:', error);
    res.status(500).json({
      message: 'Error fetching coupons',
    });
  }
};

// @desc    Use promotion coupon (agency-wide pool)
// @route   POST /api/agencies/:id/coupons/use-promotion
// @access  Private (Agency owner and agents)
export const usePromotionCoupon = async (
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
    const { propertyId } = req.body;

    if (!propertyId) {
      res.status(400).json({
        message: 'Property ID is required',
        code: 'MISSING_PROPERTY_ID'
      });
      return;
    }

    const agency = await Agency.findById(id);
    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Check if user is owner or agent of this agency
    const isOwner = String(agency.ownerId) === String(currentUser._id);
    const isAgent = agency.agents.some(id => String(id) === String(currentUser._id));

    if (!isOwner && !isAgent) {
      res.status(403).json({
        message: 'Only agency owner and agents can use promotion coupons',
        code: 'ACCESS_DENIED'
      });
      return;
    }

    // Check if agency subscription is active
    if (!agency.isSubscriptionActive()) {
      res.status(403).json({
        message: 'Agency subscription must be active to use promotion coupons',
        code: 'SUBSCRIPTION_INACTIVE'
      });
      return;
    }

    // Refresh promotion coupons if needed
    agency.refreshPromotionCoupons();

    // Check if coupons are available
    if (agency.promotionCoupons.available <= 0) {
      res.status(400).json({
        message: 'No promotion coupons available. Pool refreshes monthly.',
        code: 'NO_COUPONS_AVAILABLE',
        available: agency.promotionCoupons.available,
        monthly: agency.promotionCoupons.monthly,
        lastRefresh: agency.promotionCoupons.lastRefresh,
      });
      return;
    }

    // Decrement available coupons
    agency.promotionCoupons.available -= 1;
    agency.promotionCoupons.used += 1;
    await agency.save();

    agencyLogger.info(`✅ Agency ${agency.name} used promotion coupon for property ${propertyId} (${agency.promotionCoupons.available}/${agency.promotionCoupons.monthly} remaining)`);

    res.status(200).json({
      message: 'Promotion coupon applied successfully',
      propertyId,
      promotionCoupons: {
        available: agency.promotionCoupons.available,
        used: agency.promotionCoupons.used,
        monthly: agency.promotionCoupons.monthly,
      },
    });
  } catch (error: any) {
    agencyLogger.error('Use promotion coupon error:', error);
    res.status(500).json({
      message: 'Error using promotion coupon',
    });
  }
};

// @desc    Send promotion coupons summary email to agency owner
// @route   POST /api/agencies/:id/coupons/send-promotion-email
// @access  Private (Agency owner)
export const sendPromotionCouponsEmailEndpoint = async (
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

    // Only agency owner can send this email
    if (String(agency.ownerId) !== String(currentUser._id)) {
      res.status(403).json({ message: 'Only the agency owner can request this email' });
      return;
    }

    const user = await User.findById(String(currentUser._id));
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const promotionCoupons = agency.promotionCoupons || { monthly: 0, available: 0, used: 0 };

    // Fetch active coupon codes for this user to include in the email
    const PromotionCoupon = (await import('../../billing/models')).PromotionCoupon;
    const activeCoupons = await PromotionCoupon.find({
      generatedForUserId: currentUser._id,
      status: 'active',
      validUntil: { $gte: new Date() },
    }).lean();
    const couponCodes = activeCoupons.map((c: any) => ({
      tier: (c.applicableTiers?.[0] || 'featured') as 'highlight' | 'premium' | 'featured',
      code: c.code,
    }));

    const { sendPromotionCouponsEmail } = await import('../../notifications');
    await sendPromotionCouponsEmail({
      email: user.email,
      ownerName: user.name || 'Agency Owner',
      agencyName: agency.name,
      promotionCoupons: {
        monthly: promotionCoupons.monthly,
        available: promotionCoupons.available,
        used: promotionCoupons.used,
      },
      couponCodes,
    });

    agencyLogger.info(`📧 Promotion coupons email sent to ${user.email} for agency ${agency.name}`);
    res.json({ message: 'Promotion coupons email sent successfully' });
  } catch (error) {
    agencyLogger.error('Error sending promotion coupons email:', error);
    res.status(500).json({ message: 'Failed to send promotion coupons email' });
  }
};
