import { Request, Response } from 'express';
import { User, IUser } from '../../users/models';
import { authLogger } from '../../../infrastructure/logging/logger';
import { FREE_TIER_LIMITS, PRO_TIER_LIMITS, ENTERPRISE_TIER_LIMITS } from '../../billing';
import { defaultAvatarOptionsForUser } from '../../users';

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;

    // CRITICAL: Fetch full user from database to get ALL fields including proSubscription
    // req.user from middleware only has basic JWT payload data
    const user = await User.findById(String(currentUser._id));

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // **AUTO-SYNC AGENCY DATA**: Comprehensive sync for users in agencies
    // This fixes users who joined via coupon before the sync fix was implemented
    const Agency = (await import('../../agencies/models')).Agency;
    const Agent = (await import('../../agencies/models')).Agent;
    let memberAgency: any = null;

    // Method 1: Check if user has agency.agencyId reference
    if (user.agency?.agencyId) {
      memberAgency = await Agency.findById(user.agency.agencyId);
    }

    // Method 2: Check if user is in an agency's agents array
    if (!memberAgency) {
      memberAgency = await Agency.findOne({ agents: user._id });
    }

    // If user is in an agency, sync ALL relevant fields
    if (memberAgency) {
      let needsSync = false;

      // Sync top-level agencyId
      if (!user.agencyId || String(user.agencyId) !== String(memberAgency._id)) {
        user.agencyId = memberAgency._id as any;
        needsSync = true;
      }

      // Sync agencyName (fix "Independent Agent" or missing)
      if (!user.agencyName || user.agencyName === 'Independent Agent') {
        user.agencyName = memberAgency.name;
        needsSync = true;
      }

      // Determine if this user is the agency owner
      const isAgencyOwner = String(memberAgency.ownerId) === String(user._id);

      // Sync agency object
      if (!user.agency) {
        user.agency = { role: isAgencyOwner ? 'owner' : 'agent' };
        needsSync = true;
      }
      if (!user.agency.agencyId || String(user.agency.agencyId) !== String(memberAgency._id)) {
        user.agency.agencyId = memberAgency._id as any;
        user.agency.role = isAgencyOwner ? 'owner' : 'agent';
        needsSync = true;
      }

      // Sync subscription based on role (owner = enterprise, agent = agency_agent)
      if (!user.subscription || user.subscription.tier === 'free') {
        // Get expiration from agency or use 1 year from now
        const expiresAt = memberAgency.subscription?.expiresAt ||
                          memberAgency.featuredSubscription?.expiresAt ||
                          new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

        const Product = (await import('../../billing/models')).Product;

        if (isAgencyOwner) {
          // Agency owner gets enterprise tier
          const agencyProduct = await Product.findOne({ productId: 'agency_yearly' }).lean();
          const enterpriseListingsLimit = agencyProduct?.listingsLimit ?? ENTERPRISE_TIER_LIMITS.LISTINGS;
          const enterprisePromoCoupons = agencyProduct?.promotionCoupons ?? ENTERPRISE_TIER_LIMITS.PROMOTION_COUPONS;

          user.subscription = {
            tier: 'agency_owner',
            status: 'active',
            listingsLimit: enterpriseListingsLimit,
            activeListingsCount: user.subscription?.activeListingsCount || 0,
            privateSellerCount: user.subscription?.privateSellerCount || 0,
            agentCount: user.subscription?.agentCount || 0,
            promotionCoupons: { monthly: enterprisePromoCoupons, available: enterprisePromoCoupons, used: 0, rollover: 0, lastRefresh: new Date() },
            savedSearchesLimit: -1,
            totalPaid: user.subscription?.totalPaid || 0,
            expiresAt: expiresAt,
          };
          user.isEnterpriseTier = true;
          user.isSubscribed = true;
          user.subscriptionPlan = 'agency_yearly';
        } else {
          // Regular agency agent
          const agentProduct = await Product.findOne({ productId: 'agency_agent_yearly' }).lean();
          const agentListingsLimit = agentProduct?.listingsLimit ?? 30;

          const authNextReset = new Date();
          authNextReset.setDate(authNextReset.getDate() + 30);
          authNextReset.setHours(0, 0, 0, 0);
          user.subscription = {
            tier: 'agency_agent',
            status: 'active',
            listingsLimit: agentListingsLimit,
            activeListingsCount: user.subscription?.activeListingsCount || 0,
            privateSellerCount: user.subscription?.privateSellerCount || 0,
            agentCount: user.subscription?.agentCount || 0,
            monthlyListingsCreated: 0,
            listingsMonthResetDate: authNextReset,
            promotionCoupons: { monthly: 0, available: 0, used: 0, rollover: 0, lastRefresh: new Date() },
            savedSearchesLimit: -1,
            totalPaid: user.subscription?.totalPaid || 0,
            expiresAt: expiresAt,
          };
        }
        needsSync = true;
      }

      // Sync Agent record
      const agentRecord = await Agent.findOne({ userId: user._id });
      if (agentRecord && (!agentRecord.agencyId || agentRecord.agencyName === 'Independent Agent')) {
        agentRecord.agencyId = memberAgency._id as any;
        agentRecord.agencyName = memberAgency.name;
        await agentRecord.save();
        authLogger.info(`🔄 Auto-synced Agent record for user ${user._id}: ${memberAgency.name}`);
      }

      // **AUTO-CREATE SUBSCRIPTION DOCUMENT**: Ensure agency members have a Subscription document
      // This is needed because getCurrentSubscription checks the Subscription collection first
      const Subscription = (await import('../../billing/models')).Subscription;

      try {
        const existingAgentSubscription = await Subscription.findOne({ userId: user._id });
        // Include userId so multiple agents sharing the same coupon code don't
        // collide on the (store, transactionId) compound unique index
        const agentCouponId = user.agency?.couponCode
          ? `${user.agency.couponCode}_${user._id}`
          : `agent_${user._id}`;

        const subExpiresAt = user.subscription?.expiresAt ||
                            memberAgency.subscription?.expiresAt ||
                            new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

        if (isAgencyOwner && user.subscription?.tier === 'agency_owner') {
          // Agency owner: ensure they have an enterprise Subscription document
          if (!existingAgentSubscription) {
            await Subscription.create({
              userId: user._id,
              productId: 'agency_yearly',
              store: 'agency_creation',
              purchaseToken: `agency_owner_${user._id}`,
              transactionId: `agency_owner_${user._id}`,
              status: 'active',
              startDate: new Date(),
              renewalDate: subExpiresAt,
              expirationDate: subExpiresAt,
              autoRenewing: true,
              price: 0,
              currency: 'EUR',
              isAcknowledged: true,
            });
            authLogger.info(`✅ Auto-created Enterprise Subscription document for agency owner ${user._id}`);
          } else if (existingAgentSubscription.productId !== 'agency_yearly') {
            existingAgentSubscription.productId = 'agency_yearly';
            existingAgentSubscription.store = 'agency_creation';
            existingAgentSubscription.purchaseToken = `agency_owner_${user._id}`;
            existingAgentSubscription.transactionId = `agency_owner_${user._id}`;
            existingAgentSubscription.status = 'active';
            existingAgentSubscription.expirationDate = subExpiresAt;
            existingAgentSubscription.renewalDate = subExpiresAt;
            existingAgentSubscription.expiryReminderSent = false;
            await existingAgentSubscription.save();
            authLogger.info(`✅ Auto-updated Subscription to Enterprise for agency owner ${user._id}`);
          }
        } else if (!isAgencyOwner && user.subscription?.tier === 'agency_agent') {
          // Regular agency agent
          if (!existingAgentSubscription) {
            await Subscription.create({
              userId: user._id,
              productId: 'agency_agent_yearly',
              store: 'agency_coupon',
              purchaseToken: agentCouponId,
              transactionId: agentCouponId,
              status: 'active',
              startDate: user.agency?.joinedAt || new Date(),
              renewalDate: subExpiresAt,
              expirationDate: subExpiresAt,
              autoRenewing: true,
              price: 0,
              currency: 'EUR',
              isAcknowledged: true,
            });
            authLogger.info(`✅ Auto-created Subscription document for agency agent ${user._id}`);
          } else if (existingAgentSubscription.productId !== 'agency_agent_yearly') {
            existingAgentSubscription.productId = 'agency_agent_yearly';
            existingAgentSubscription.store = 'agency_coupon';
            existingAgentSubscription.purchaseToken = agentCouponId;
            existingAgentSubscription.transactionId = agentCouponId;
            existingAgentSubscription.status = 'active';
            existingAgentSubscription.price = 0;
            existingAgentSubscription.autoRenewing = true;
            existingAgentSubscription.expirationDate = subExpiresAt;
            existingAgentSubscription.renewalDate = subExpiresAt;
            existingAgentSubscription.expiryReminderSent = false;
            await existingAgentSubscription.save();
            authLogger.info(`✅ Auto-updated Subscription document for agency agent ${user._id}`);
          }
        }
      } catch (subError: any) {
        // Don't let subscription sync errors break the /me endpoint —
        // the next request will retry automatically
        if (subError.code === 11000) {
          authLogger.warn(`Auto-sync: duplicate subscription key for ${user._id}, skipping`);
        } else {
          authLogger.error(`Auto-sync: subscription error for ${user._id}:`, subError);
        }
      }

      if (needsSync) {
        authLogger.info(`🔄 Auto-synced agency data for user ${user._id}: ${memberAgency.name}`);
      }
    }

    // **AUTO-MIGRATION & SYNC**: Initialize or sync subscription object
    const Property = (await import('../../properties/models')).Property;
    const Subscription = (await import('../../billing/models')).Subscription;
    const Product = (await import('../../billing/models')).Product;

    // Check if user has an active Pro subscription (legacy or new system)
    let tier: 'free' | 'pro' | 'agency_owner' | 'agency_agent' | 'buyer' = 'free';
    let listingsLimit = FREE_TIER_LIMITS.LISTINGS;
    let promotionCoupons = { monthly: FREE_TIER_LIMITS.PROMOTION_COUPONS, available: FREE_TIER_LIMITS.PROMOTION_COUPONS, used: 0, rollover: 0, lastRefresh: new Date() };
    let savedSearchesLimit = FREE_TIER_LIMITS.SAVED_SEARCHES;
    let subscriptionExpiresAt: Date | undefined;
    let subscriptionStatus: string = 'active';
    let subscriptionProductId: string | undefined;

    // **CRITICAL: Check Subscriptions collection - this is the source of truth**
    // Handle both ObjectId and string userId formats for compatibility
    const userIdVariants = [user._id, String(user._id)];


    // PRIORITY 1: Check for active/trial subscriptions
    let dbSubscription = await Subscription.findOne({
      userId: { $in: userIdVariants },
      status: { $in: ['active', 'trial', 'grace'] },
      expirationDate: { $gt: new Date() },
    }).sort({ expirationDate: -1 });

    // PRIORITY 2: If no active, check for pending_cancellation or cancelled subscription that hasn't expired yet
    if (!dbSubscription) {
      dbSubscription = await Subscription.findOne({
        userId: { $in: userIdVariants },
        status: { $in: ['pending_cancellation', 'canceled'] },
        expirationDate: { $gt: new Date() },
      }).sort({ expirationDate: -1 });

    }

    // Debug: Log all subscriptions for this user if none found
    if (!dbSubscription) {
      const allUserSubs = await Subscription.find({
        userId: { $in: userIdVariants },
      }).sort({ createdAt: -1 }).limit(3);

      if (allUserSubs.length > 0) {
        allUserSubs.forEach(sub => {
        });
      } else {
      }
    }

    if (dbSubscription) {
      const productId = dbSubscription.productId;
      subscriptionProductId = productId;
      subscriptionStatus = dbSubscription.status;

      // Look up product limits from DB - single source of truth
      const dbProduct = productId ? await Product.findOne({ productId }).lean() : null;

      // Check if it's a Pro subscription
      if (productId?.includes('pro') || productId === 'pro_monthly' || productId === 'pro_yearly') {
        tier = 'pro';
        // Use DB product listingsLimit if available, fallback to constants
        if (productId === 'pro_monthly' || productId === 'seller_pro_monthly') {
          listingsLimit = dbProduct?.listingsLimit ?? PRO_TIER_LIMITS.MONTHLY.LISTINGS;
        } else if (productId === 'pro_yearly' || productId === 'seller_pro_yearly') {
          listingsLimit = dbProduct?.listingsLimit ?? PRO_TIER_LIMITS.YEARLY.LISTINGS;
        } else {
          listingsLimit = dbProduct?.listingsLimit ?? PRO_TIER_LIMITS.YEARLY.LISTINGS;
        }
        const proMonthlyCoupons = dbProduct?.promotionCoupons ?? PRO_TIER_LIMITS.YEARLY.PROMOTION_COUPONS;
        promotionCoupons = { monthly: proMonthlyCoupons, available: proMonthlyCoupons, used: 0, rollover: 0, lastRefresh: new Date() };
        savedSearchesLimit = dbProduct?.savedSearchesLimit ?? PRO_TIER_LIMITS.YEARLY.SAVED_SEARCHES;
        subscriptionExpiresAt = dbSubscription.expirationDate;
      } else if (productId?.includes('enterprise') || productId?.includes('agency')) {
        tier = 'agency_owner';
        listingsLimit = dbProduct?.listingsLimit ?? ENTERPRISE_TIER_LIMITS.LISTINGS;
        const agencyMonthlyCoupons = dbProduct?.promotionCoupons ?? ENTERPRISE_TIER_LIMITS.PROMOTION_COUPONS;
        promotionCoupons = { monthly: agencyMonthlyCoupons, available: agencyMonthlyCoupons, used: 0, rollover: 0, lastRefresh: new Date() };
        savedSearchesLimit = dbProduct?.savedSearchesLimit ?? ENTERPRISE_TIER_LIMITS.SAVED_SEARCHES;
        subscriptionExpiresAt = dbSubscription.expirationDate;
      }
    } else {
      // **NO VALID SUBSCRIPTION FOUND** - check if user.subscription thinks they have Pro and downgrade
      // Skip agency tiers — agency_owner and agency_agent get subscriptions via the agency system, not the Subscription collection
      if (user.subscription && user.subscription.tier !== 'free' && user.subscription.tier !== 'buyer' && user.subscription.tier !== 'agency_agent' && user.subscription.tier !== 'agency_owner') {
        subscriptionStatus = 'expired';
      }
    }

    // PRIORITY 2: Sync from proSubscription (legacy system) - only if not already Pro from Subscriptions
    if (tier === 'free' && user.proSubscription?.isActive) {
      tier = 'pro';
      // Legacy proSubscription - default to yearly limits
      listingsLimit = user.proSubscription.totalListingsLimit || PRO_TIER_LIMITS.YEARLY.LISTINGS;
      if (user.proSubscription.promotionCoupons) {
        promotionCoupons = {
          monthly: user.proSubscription.promotionCoupons.monthly || 3,
          available: user.proSubscription.promotionCoupons.available || 3,
          used: user.proSubscription.promotionCoupons.used || 0,
          rollover: 0,
          lastRefresh: new Date(),
        };
      }
      savedSearchesLimit = -1; // Unlimited for Pro
      subscriptionExpiresAt = user.proSubscription.expiresAt;
    }

    // **ALWAYS COUNT** existing active properties from database (single source of truth)
    const existingProperties = await Property.find({
      sellerId: user._id,
      status: { $in: ['active', 'pending', 'draft'] }
    });

    const activeListingsCount = existingProperties.length;
    const privateSellerCount = existingProperties.filter((p: any) => p.createdAsRole === 'private_seller').length;
    const agentCount = existingProperties.filter((p: any) => p.createdAsRole === 'agent').length;


    if (!user.subscription) {
      // Initialize new subscription
      user.subscription = {
        tier,
        status: subscriptionStatus as 'active' | 'trial' | 'grace' | 'canceled' | 'expired' | 'pending_cancellation',
        listingsLimit,
        activeListingsCount,
        privateSellerCount,
        agentCount,
        promotionCoupons,
        savedSearchesLimit,
        totalPaid: 0,
        startDate: user.proSubscription?.startedAt || new Date(),
        expiresAt: subscriptionExpiresAt || user.proSubscription?.expiresAt,
      };
    } else {
      // Sync existing subscription counters from database
      user.subscription.activeListingsCount = activeListingsCount;
      user.subscription.privateSellerCount = privateSellerCount;
      user.subscription.agentCount = agentCount;

      // **CRITICAL: Always sync tier and status from database truth**
      // If DB shows Pro (from active or cancelled-but-valid subscription), update to Pro
      if (tier === 'pro' && user.subscription.tier !== 'pro') {
        user.subscription.tier = 'pro';
        user.subscription.listingsLimit = listingsLimit; // Use plan-specific limit (20 or 250)
        user.subscription.expiresAt = subscriptionExpiresAt;
      } else if (tier === 'agency_owner' && user.subscription.tier !== 'agency_owner') {
        user.subscription.tier = 'agency_owner';
        user.subscription.listingsLimit = listingsLimit; // Use DB Product value (falls back to ENTERPRISE_TIER_LIMITS.LISTINGS)
        user.subscription.expiresAt = subscriptionExpiresAt;
      }

      // **AUTO-DOWNGRADE: If NO valid subscription in DB, downgrade to free**
      // Skip agency tiers — agency_owner and agency_agent get subscriptions via the agency system, not the Subscription collection
      if (subscriptionStatus === 'expired' && user.subscription.tier !== 'free' && user.subscription.tier !== 'buyer' && user.subscription.tier !== 'agency_agent' && user.subscription.tier !== 'agency_owner') {
        user.subscription.tier = 'free';
        user.subscription.status = 'expired';
        user.subscription.listingsLimit = FREE_TIER_LIMITS.LISTINGS;
        user.subscription.promotionCoupons = { monthly: FREE_TIER_LIMITS.PROMOTION_COUPONS, available: FREE_TIER_LIMITS.PROMOTION_COUPONS, used: 0, rollover: 0, lastRefresh: new Date() };
        user.subscription.savedSearchesLimit = FREE_TIER_LIMITS.SAVED_SEARCHES;
        user.subscription.expiresAt = undefined;
      } else {
        // Sync status from DB
        user.subscription.status = subscriptionStatus as 'active' | 'trial' | 'grace' | 'canceled' | 'expired' | 'pending_cancellation';
        if (subscriptionExpiresAt) {
          user.subscription.expiresAt = subscriptionExpiresAt;
        }
      }

      // Sync listingsLimit for all paid tiers based on their actual DB Product value
      // BUT: respect admin overrides — when an admin manually sets a custom limit
      // via /admin/subscriptions/listing-limit/:userId, they update both
      // user.subscription.listingsLimit and user.activeListingsLimit to the same value.
      // If activeListingsLimit differs from the product default, that's the admin
      // override and must be preserved (otherwise getMe stomps it on every call).
      if (listingsLimit > 0 && user.subscription.tier !== 'free' && user.subscription.tier !== 'buyer') {
        const hasAdminOverride =
          typeof user.activeListingsLimit === 'number' &&
          user.activeListingsLimit !== listingsLimit;

        if (hasAdminOverride) {
          // Preserve admin's custom limit on subscription.listingsLimit
          user.subscription.listingsLimit = user.activeListingsLimit as number;
        } else if (user.subscription.listingsLimit !== listingsLimit) {
          // No override — sync to product default
          user.subscription.listingsLimit = listingsLimit;
        }
      }

    }

    // Accounts created before avatars were stored have no character of their
    // own, so every surface invented one from whichever id it held and the same
    // person came out looking like two. Fill it in on the way past, seeded with
    // the id their own profile has always generated from — the face they know
    // does not change, it just becomes the one everyone else sees too.
    if (!user.avatarOptions && !user.avatarUrl) {
      user.avatarOptions = defaultAvatarOptionsForUser(String(user._id), user.gender);
    }

    await user.save();

    res.json({
      user: {
        id: String(user._id),
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        provider: user.provider || 'local',
        hasPassword: !!user.password,
        isEmailVerified: user.isEmailVerified,
        availableRoles: user.availableRoles,
        activeRole: user.activeRole,
        primaryRole: user.primaryRole,
        avatarUrl: user.avatarUrl ?? null,
        avatarOptions: user.avatarOptions ?? null,
        gender: user.gender,
        city: user.city,
        country: user.country,
        agencyId: user.agencyId ? String(user.agencyId) : undefined,
        agencyName: user.agencyName,
        agency: user.agency,
        agentId: user.agentId,
        licenseNumber: user.licenseNumber,
        licenseVerified: user.licenseVerified,
        isSubscribed: user.isSubscribed,
        isEnterpriseTier: user.isEnterpriseTier || false,
        subscriptionPlan: user.subscriptionPlan,
        subscriptionExpiresAt: user.subscriptionExpiresAt,
        // SECURITY: Only expose sanitized subscription info, not raw internal objects
        subscription: user.subscription ? {
          tier: user.subscription.tier,
          status: user.subscription.status,
          productId: subscriptionProductId,
          listingsLimit: user.subscription.listingsLimit,
          activeListingsCount: user.subscription.activeListingsCount,
          listingsCreatedThisMonth: user.subscription.listingsCreatedThisMonth || 0,
          monthResetDate: user.subscription.monthResetDate,
          privateSellerCount: user.subscription.privateSellerCount,
          agentCount: user.subscription.agentCount,
          promotionCoupons: user.subscription.promotionCoupons,
          savedSearchesLimit: user.subscription.savedSearchesLimit,
          expiresAt: user.subscription.expiresAt,
        } : undefined,
      },
    });
  } catch (error: any) {
    authLogger.error('Get me error:', error);
    res.status(500).json({ message: 'Error fetching user' });
  }
};
