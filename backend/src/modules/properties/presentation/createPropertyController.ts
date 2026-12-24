import { Request, Response } from 'express';
import { parseAuctionField, insertDrafts, validateDrafts } from '../../visits';
import Property from '../infrastructure/models/Property';
import type { PropertyImageTag } from '../../../shared/listing/propertyImageTags';
import { User, IUser } from '../../users/models';
import { Agent } from '../../agencies/models';
import { geocodeProperty } from '../../geo';
import { incrementActiveListings } from '../../users';
import { organizeListingMedia } from '../../media';
import { notifyListingPublished } from '../application/listingObservers';
import { recordPriceChange } from '../application/priceHistoryService';
import { FREE_TIER_LIMITS, PRO_TIER_LIMITS } from '../../billing';
import { notifyAdmins } from '../../notifications';
import { emitPropertyCreated } from '../infrastructure/propertySocket';
import { propertyLogger } from '../../../infrastructure/logging/logger';
import { invalidateCache } from '../../../infrastructure/cache/responseCache';
import { respondIfValidationError } from './propertyValidation';
import { parseSpaceItems, spaceItemTotals } from '../../../shared/listing/spaceItems';
import { fileDraftListingMedia } from '../application/draftListingMedia';
import { ALLOWED_PROPERTY_FIELDS } from '../domain/listingFields';

// @desc    Create new property
// @route   POST /api/properties
// @access  Private
export const createProperty = async (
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

    // Optional open houses picked in the listing form. Checked before anything
    // is saved so a bad date is fixed in the form instead of half-creating.
    const openHouseDrafts = await validateDrafts(req.body.openHouses, null);
    if (openHouseDrafts.ok === false) {
      res.status(400).json({
        message: 'Validation failed',
        errors: [{ field: 'openHouses', message: openHouseDrafts.error }],
      });
      return;
    }
    // Optional auction details, checked before anything is saved.
    const auctionInput = parseAuctionField(req.body.auction, new Date());
    if (auctionInput.ok === false) {
      res.status(400).json({ message: 'Validation failed', errors: [{ field: 'auction', message: auctionInput.error }] });
      return;
    }
    // Optional named balconies, terraces, basement rooms and parking spots.
    const spaceItemsInput = parseSpaceItems(req.body.spaceItems);
    if (spaceItemsInput.ok === false) {
      res.status(400).json({ message: 'Validation failed', errors: [{ field: 'spaceItems', message: spaceItemsInput.error }] });
      return;
    }

    // **CRITICAL: Verify subscription status from database - this is the source of truth**
    const Subscription = (await import('../../billing/models')).Subscription;

    // First check for active/trial/grace subscriptions
    let validSubscription = await Subscription.findOne({
      userId: user._id,
      status: { $in: ['active', 'trial', 'grace'] },
      expirationDate: { $gt: new Date() }
    }).sort({ expirationDate: -1 });

    // Also check for cancelled subscriptions that haven't expired yet (user can still use until expiration)
    if (!validSubscription) {
      validSubscription = await Subscription.findOne({
        userId: user._id,
        status: 'canceled',
        expirationDate: { $gt: new Date() }
      }).sort({ expirationDate: -1 });

      if (validSubscription) {
        // User has cancelled subscription, still valid
      }
    }

    // **AUTO-DOWNGRADE: If NO valid subscription in DB but user thinks they have Pro, downgrade to free**
    // Skip agency tiers — agency_owner and agency_agent get subscriptions via the agency system, not the Subscription collection
    if (!validSubscription && user.subscription && user.subscription.tier !== 'free' && user.subscription.tier !== 'buyer' && user.subscription.tier !== 'agency_agent' && user.subscription.tier !== 'agency_owner') {
      // User has no active subscription, downgrading to free
      user.subscription.tier = 'free';
      user.subscription.status = 'expired';
      user.subscription.listingsLimit = FREE_TIER_LIMITS.LISTINGS; // Free tier limit
      user.subscription.promotionCoupons = {
        monthly: 0,
        available: 0,
        used: 0,
        rollover: 0,
        lastRefresh: new Date(),
      };

      // Also update legacy fields
      user.isSubscribed = false;
      user.subscriptionPlan = undefined;
      user.subscriptionExpiresAt = undefined;
      if (user.proSubscription) {
        user.proSubscription.isActive = false;
      }

      await user.save();
      // User downgraded to free tier
    }

    // If user has valid subscription but proSubscription not set, sync it now
    if (validSubscription && (!user.proSubscription || !user.proSubscription.isActive)) {
      // Auto-syncing Pro subscription

      const Product = (await import('../../billing/models')).Product;
      const product = await Product.findOne({ productId: validSubscription.productId });

      // Determine the correct listing limit based on product or plan type
      const isYearlyPlan = validSubscription.productId.includes('yearly');
      const defaultListingLimit = isYearlyPlan ? PRO_TIER_LIMITS.YEARLY.LISTINGS : PRO_TIER_LIMITS.MONTHLY.LISTINGS;

      user.proSubscription = {
        isActive: true,
        plan: isYearlyPlan ? 'pro_yearly' : 'pro_monthly',
        expiresAt: validSubscription.expirationDate,
        startedAt: validSubscription.startDate,
        totalListingsLimit: product?.listingsLimit || defaultListingLimit,
        activeListingsCount: user.proSubscription?.activeListingsCount || 0,
        privateSellerCount: user.proSubscription?.privateSellerCount || 0,
        agentCount: user.proSubscription?.agentCount || 0,
        promotionCoupons: {
          monthly: product?.promotionCoupons || 3,
          available: user.proSubscription?.promotionCoupons?.available || (product?.promotionCoupons || 3),
          used: user.proSubscription?.promotionCoupons?.used || 0,
          highlightCoupons: product?.highlightedCoupons || 2,
          usedHighlightCoupons: user.proSubscription?.promotionCoupons?.usedHighlightCoupons || 0,
        },
      };

      user.isSubscribed = true;
      user.subscriptionPlan = validSubscription.productId;
      user.subscriptionExpiresAt = validSubscription.expirationDate;

      await user.save();
      // Pro subscription auto-synced
    }

    // Initialize subscription object if doesn't exist (for existing users migration)
    if (!user.subscription) {
      // Check if user has an active Pro subscription (legacy or new system)
      let tier: 'free' | 'pro' | 'agency_owner' | 'agency_agent' | 'buyer' = 'free';
      let listingsLimit = FREE_TIER_LIMITS.LISTINGS;
      let promotionCoupons = { monthly: 0, available: 0, used: 0, rollover: 0, lastRefresh: new Date() };
      let savedSearchesLimit = FREE_TIER_LIMITS.SAVED_SEARCHES;

      // Sync from proSubscription (legacy system)
      if (user.proSubscription?.isActive) {
        tier = 'pro';
        // Default to yearly limit for legacy subscriptions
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
        // Migrating Pro subscription
      }

      // Count existing active properties to initialize counters correctly
      const existingProperties = await Property.find({
        sellerId: user._id,
        status: { $in: ['active', 'pending', 'draft'] }
      });

      const activeListingsCount = existingProperties.length;
      const privateSellerCount = existingProperties.filter(p => p.createdAsRole === 'private_seller').length;
      const agentCount = existingProperties.filter(p => p.createdAsRole === 'agent').length;

      // Found existing properties

      user.subscription = {
        tier,
        status: 'active',
        listingsLimit,
        activeListingsCount,
        privateSellerCount,
        agentCount,
        promotionCoupons,
        savedSearchesLimit,
        totalPaid: 0,
        startDate: user.proSubscription?.startedAt || new Date(),
        expiresAt: user.proSubscription?.expiresAt,
      };
      await user.save();
      // Subscription initialized
    }

    // Determine which role is being used to create this listing
    // PRIORITY: Use the role explicitly selected by user in the form, NOT the profile default
    const validRoles = ['private_seller', 'agent'];
    let createdAsRole = 'private_seller'; // Default fallback

    // Determine role for listing

    if (req.body.createdAsRole && validRoles.includes(req.body.createdAsRole)) {
      // Use the explicitly selected role from the form
      createdAsRole = req.body.createdAsRole;
    } else if (user.activeRole && validRoles.includes(user.activeRole)) {
      // Fallback to user's active role if form value is invalid
      createdAsRole = user.activeRole;
    } else if (user.role && validRoles.includes(user.role)) {
      // Last fallback to user's primary role
      createdAsRole = user.role;
    }

    // Update user's activeRole to match what they selected (for future consistency)
    if (user.activeRole !== createdAsRole && validRoles.includes(createdAsRole)) {
      user.activeRole = createdAsRole as 'private_seller' | 'agent';
    }

    // Buyers without an active paid subscription (listingsLimit === 0) cannot create listings.
    // Buyer Pro subscribers get listingsLimit = 3 and ARE allowed.
    if (user.role === 'buyer' && (user.subscription?.listingsLimit ?? 0) === 0) {
      res.status(403).json({
        message: 'Buyers cannot create property listings. Upgrade to Buyer Pro to post up to 3 listings.',
        code: 'BUYER_CANNOT_CREATE_LISTING',
        availableRoles: user.availableRoles,
      });
      return;
    }

    // Buyer Pro posts always go under 'private_seller' role context
    if (user.role === 'buyer') {
      createdAsRole = 'private_seller';
    }

    // **Phone number is required to create a listing**
    if (!user.phone || user.phone.trim() === '') {
      res.status(422).json({
        message: 'A mobile phone number is required to create a listing. Please add your phone number in Profile Settings first.',
        code: 'PHONE_REQUIRED',
      });
      return;
    }

    // **At least one photo is required to create a listing**
    const submittedImages = Array.isArray(req.body.images) ? req.body.images : [];
    const hasImage = submittedImages.some(
      (img: any) => typeof img === 'string' ? img.trim() !== '' : !!img?.url
    );
    if (!hasImage) {
      res.status(422).json({
        message: 'At least one photo is required to create a listing.',
        code: 'IMAGES_REQUIRED',
      });
      return;
    }

    // Agency agents can post as either agent or private_seller.
    // When posting as private_seller, the listing won't appear on the agency page.
    // Their profile role remains "agent" - only the listing's createdAsRole changes.

    // Import services for listing management
    const listingLimitService = require('../../billing').listingLimitService;

    // Check listing limits based on subscription tier
    const tier = user.subscription.tier || 'free';
    const isProUser = !!(user.subscriptionPlan && (tier === 'pro' || tier === 'agency_agent' || tier === 'agency_owner'));
    let monthlyAllowance = 0;

    if (isProUser) {
      // MONTHLY MODEL: Pro/agency users — check listingsCreatedThisMonth against product allowance
      try {
        // Prefer stored subscription limit (may be admin-overridden) over product default
        monthlyAllowance = user.subscription.listingsLimit ||
          await listingLimitService.getMonthlyAllowance(user.subscriptionPlan);

        // Initialize monthResetDate if not set (first time using monthly model)
        if (!user.subscription.monthResetDate) {
          user.subscription.monthResetDate = new Date();
          await user.save();
        }

        // Reset counter only if calendar month has actually changed since last reset
        if (listingLimitService.isMonthBoundaryPassed(user.subscription.monthResetDate)) {
          user.subscription.listingsCreatedThisMonth = 0;
          user.subscription.monthResetDate = new Date();
          await user.save();
        }

        const created = user.subscription.listingsCreatedThisMonth || 0;

        if (created >= monthlyAllowance) {
          res.status(403).json({
            message: `You have reached your monthly listing limit (${created}/${monthlyAllowance}). Resets at the start of next month.`,
            code: 'MONTHLY_LISTING_LIMIT_REACHED',
            tier,
            created,
            monthlyAllowance,
          });
          return;
        }
      } catch (error: any) {
        propertyLogger.error('Error checking monthly listing limit', { userId: user._id, error: error.message });
        res.status(500).json({
          message: 'Error checking listing limits. Please try again.',
          code: 'LISTING_LIMIT_CHECK_ERROR',
        });
        return;
      }
    }

    // ATOMIC check-and-increment to prevent race conditions
    const roleCountField = createdAsRole === 'agent'
      ? 'subscription.agentCount'
      : 'subscription.privateSellerCount';

    const incrementFields: Record<string, number> = {
      'subscription.activeListingsCount': 1,
      [roleCountField]: 1,
      listingsCount: 1,
      totalListingsCreated: 1,
    };

    let atomicFilter: Record<string, any>;

    if (isProUser && monthlyAllowance > 0) {
      // Pro/agency: atomically check and increment the monthly counter
      incrementFields['subscription.listingsCreatedThisMonth'] = 1;
      atomicFilter = {
        _id: user._id,
        'subscription.listingsCreatedThisMonth': { $lt: monthlyAllowance },
      };
    } else {
      // Free tier: atomically check and increment total active count
      const freeLimit = FREE_TIER_LIMITS.LISTINGS;
      atomicFilter = {
        _id: user._id,
        'subscription.activeListingsCount': { $lt: freeLimit },
      };
    }

    const atomicResult = await User.findOneAndUpdate(
      atomicFilter,
      { $inc: incrementFields },
      { new: true }
    );

    if (!atomicResult) {
      const freshUser = await User.findById(user._id);
      if (isProUser) {
        const currentCount = freshUser?.subscription?.listingsCreatedThisMonth || 0;
        res.status(403).json({
          message: `Monthly listing limit reached (${currentCount}/${monthlyAllowance}). Resets at the start of next month.`,
          code: 'MONTHLY_LISTING_LIMIT_REACHED',
          tier,
          created: currentCount,
          monthlyAllowance,
        });
      } else {
        const freeLimit = FREE_TIER_LIMITS.LISTINGS;
        const currentCount = freshUser?.subscription?.activeListingsCount || 0;
        res.status(403).json({
          message: `You have reached your free tier limit of ${freeLimit} active listings. Upgrade to Pro for more listings!`,
          code: 'FREE_LISTING_LIMIT_REACHED',
          tier,
          limit: freeLimit,
          current: currentCount,
          upgradeAvailable: true,
        });
      }
      return;
    }

    // Geocode the property address automatically
    // Only geocode if we have at least city and country (for precision)
    const coordinates = await geocodeProperty({
      address: req.body.address,
      city: req.body.city,
      country: req.body.country,
    });

    // Whitelist allowed fields to prevent mass assignment attacks
    // (e.g., attacker setting isPromoted, views, saves, etc.)
    const sanitizedBody: Record<string, any> = {};
    for (const field of ALLOWED_PROPERTY_FIELDS) {
      if (req.body[field] !== undefined) {
        sanitizedBody[field] = req.body[field];
      }
    }
    // The counts and areas follow the named spaces when those were sent.
    if (spaceItemsInput.value !== undefined) {
      sanitizedBody.spaceItems = spaceItemsInput.value;
      Object.assign(sanitizedBody, spaceItemTotals(spaceItemsInput.value));
    }

    const propertyData = {
      ...sanitizedBody,
      sellerId: String(currentUser._id),
      // Luxury villas publish immediately; admin review is optional curation
      // (an admin can still reject one, which hides it). Set server-side so a
      // client can never set this itself — villaApprovalStatus is deliberately
      // absent from ALLOWED_PROPERTY_FIELDS.
      ...(sanitizedBody.propertyType === 'luxury-villa' && {
        villaApprovalStatus: 'approved' as const,
      }),
      // Add user identification for 1:1 relationship tracking
      createdByName: user.name,
      createdByEmail: user.email,
      // Role context tracking
      createdAsRole,
      ...(createdAsRole === 'agent' && {
        createdByAgencyName: user.agencyName,
        createdByAgencyId: user.agencyId || undefined,
        createdByLicenseNumber: user.licenseNumber,
      }),
      // Override with geocoded coordinates if geocoding succeeded, otherwise keep frontend values
      ...(coordinates.lat && coordinates.lng && {
        lat: coordinates.lat,
        lng: coordinates.lng,
      }),
    };

    // Property created with coordinates

    let property;
    try {
      property = await Property.create({
        ...propertyData,
        ...(auctionInput.value ? { auction: auctionInput.value, nextEventAt: auctionInput.value.startsAt } : {}),
      });
    } catch (createError) {
      // Property creation failed — roll back the atomic counter increment
      await User.findByIdAndUpdate(user._id, {
        $inc: {
          'subscription.activeListingsCount': -1,
          [roleCountField]: -1,
          listingsCount: -1,
          totalListingsCreated: -1,
        },
      });
      throw createError;
    }

    // Best-effort: the listing is live either way, and the seller can add the
    // open house again from My Listings if saving it failed.
    if (openHouseDrafts.value.length > 0) {
      await insertDrafts(String(property._id), String(user._id), openHouseDrafts.value)
        .catch((err) => propertyLogger.error('Failed to save open houses for new listing:', err));
    }

    // The frontend uploads images as drafts before the property exists, so
    // file them now under the listing's own folder
    // (users/{name}_{userId}/listings/{title}-{ref}_{propertyId}/photos).
    // Best-effort: a failure here must not fail listing creation.
    try {
      if (Array.isArray(property.images) && property.images.length > 0) {
        const organized = await organizeListingMedia(
          property.images.map((i) => ({ url: i.url, publicId: i.publicId, tag: i.tag })),
          String(property.sellerId),
          String(property._id),
          property.title
        );
        // organizeListingMedia returns one entry per input, in order, so each
        // photo's floor plan spot is carried across by index.
        const spots = property.images.map((i) => i.floorplanSpot);
        property.images = organized.map((i, idx) => ({
          url: i.url,
          publicId: i.publicId,
          tag: (i.tag as PropertyImageTag) ?? 'other',
          ...(spots[idx] ? { floorplanSpot: spots[idx] } : {}),
        })) as typeof property.images;

        const main = organized.find((i) => i.tag === 'main') ?? organized[0];
        if (main) {
          property.imageUrl = main.url;
          property.imagePublicId = main.publicId;
        }
      }

      // Standalone floorplan (stored separately from images[]) — relocate too.
      if (property.floorplanPublicId) {
        const [organizedFloorplan] = await organizeListingMedia(
          [{ url: property.floorplanUrl ?? '', publicId: property.floorplanPublicId, tag: 'floorplan' }],
          String(property.sellerId),
          String(property._id),
          property.title
        );
        if (organizedFloorplan) {
          property.floorplanUrl = organizedFloorplan.url;
          property.floorplanPublicId = organizedFloorplan.publicId;
        }
      }

      // Anything still in drafts (e.g. the floor-plan gallery).
      await fileDraftListingMedia(property);

      await property.save();
    } catch (organizeError) {
      propertyLogger.error('Failed to organize listing media (non-fatal):', organizeError);
    }

    // Counters were already incremented atomically above (the findOneAndUpdate).
    // Use atomicResult for accurate counts in the response.
    const updatedUser = atomicResult;

    // Update stats for active listings
    if (sanitizedBody.status === 'active') {
      await incrementActiveListings(String(user._id));

      // Trigger instant alerts for saved searches that match this property
      // Run asynchronously to not block the response
      notifyListingPublished(String(property._id)).catch(err => {
        propertyLogger.error('Error processing instant alerts:', err);
      });
    }

    // Update agent activeListings count if user is an agent
    if (user.role === 'agent') {
      const agent = await Agent.findOne({ userId: user._id });
      if (agent) {
        agent.activeListings += 1;
        await agent.save();
      }
    }

    // Populate seller info
    await property.populate('sellerId', 'name email phone avatarUrl avatarOptions gender role agencyName');

    // Record initial price in history (skip negotiable listings where price is 0)
    if (property.price > 0) {
      recordPriceChange(String(property._id), property.price).catch((err) => {
        propertyLogger.error('Error recording initial price history:', err);
      });
    }

    // Emit real-time event for instant updates across all connected clients
    emitPropertyCreated(property.toObject());

    notifyAdmins({
      kind: 'listing_created',
      propertyId: String(property._id),
      title: property.title,
      price: property.price,
      city: property.city,
      country: property.country,
      status: property.status,
      listingType: property.listingType,
      sellerName: property.createdByName || user.name,
      sellerEmail: property.createdByEmail || user.email,
    });

    // Invalidate properties cache so new listing appears immediately in search
    invalidateCache('/api/properties');

    // Return updated subscription info so frontend can update UI immediately
    res.status(201).json({
      property,
      updatedSubscription: {
        activeListingsCount: updatedUser.subscription?.activeListingsCount,
        privateSellerCount: updatedUser.subscription?.privateSellerCount,
        agentCount: updatedUser.subscription?.agentCount,
        listingsLimit: updatedUser.subscription?.listingsLimit,
        listingsCreatedThisMonth: updatedUser.subscription?.listingsCreatedThisMonth,
        monthResetDate: updatedUser.subscription?.monthResetDate,
        tier: updatedUser.subscription?.tier,
      },
    });
  } catch (error: any) {
    // A rejected field is the client's mistake, not a server fault.
    if (respondIfValidationError(res, error)) return;
    propertyLogger.error('Create property error:', error);
    res.status(500).json({ message: 'Error creating property' });
  }
};
