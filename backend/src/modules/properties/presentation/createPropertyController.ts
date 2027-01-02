import { Request, Response } from 'express';
import { parseAuctionField, insertDrafts, validateDrafts } from '../../visits';
import Property from '../infrastructure/models/Property';
import { User, IUser } from '../../users/models';
import { Agent } from '../../agencies/models';
import { geocodeProperty } from '../../geo';
import { incrementActiveListings } from '../../users';
import { notifyListingPublished } from '../application/listingObservers';
import { recordPriceChange } from '../application/priceHistoryService';
import { reserveListing, syncSellerPlan } from '../../billing';
import { notifyAdmins } from '../../notifications';
import { emitPropertyCreated } from '../infrastructure/propertySocket';
import { propertyLogger } from '../../../infrastructure/logging/logger';
import { invalidateCache } from '../../../infrastructure/cache/responseCache';
import { respondIfValidationError } from './propertyValidation';
import { parseSpaceItems } from '../../../shared/listing/spaceItems';
import { fileNewListingMedia } from '../application/fileNewListingMedia';
import { listingRoleOf, newListingData } from '../domain/newListing';
import { countListingsOf } from '../infrastructure/sellerListingCounts';
import { listingNumberProblems } from '../domain/listingNumbers';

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

    const numberProblems = listingNumberProblems(req.body ?? {});
    if (numberProblems.length > 0) {
      res.status(400).json({ message: 'Validation failed', errors: numberProblems });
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

    // The plan on the user record is brought in line with what was paid first
    await syncSellerPlan(user, () => countListingsOf(user._id));

    let createdAsRole = listingRoleOf(user, req.body.createdAsRole);
    // The next listing starts from the role chosen for this one
    if (user.activeRole !== createdAsRole) user.activeRole = createdAsRole;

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

    const place = await reserveListing(user, createdAsRole);
    if (place.ok === false) {
      res.status(place.refusal.status).json(place.refusal.body);
      return;
    }

    // Geocode the property address automatically
    // Only geocode if we have at least city and country (for precision)
    const coordinates = await geocodeProperty({
      address: req.body.address,
      city: req.body.city,
      country: req.body.country,
    });

    const propertyData = newListingData({ body: req.body, spaceItems: spaceItemsInput.value, seller: user, createdAsRole, coordinates });

    let property;
    try {
      property = await Property.create({
        ...propertyData,
        ...(auctionInput.value ? { auction: auctionInput.value, nextEventAt: auctionInput.value.startsAt } : {}),
      });
    } catch (createError) {
      await place.release();
      throw createError;
    }

    // Best-effort: the listing is live either way, and the seller can add the
    // open house again from My Listings if saving it failed.
    if (openHouseDrafts.value.length > 0) {
      await insertDrafts(String(property._id), String(user._id), openHouseDrafts.value)
        .catch((err) => propertyLogger.error('Failed to save open houses for new listing:', err));
    }

    // Best-effort: a failure here must not fail listing creation.
    try {
      await fileNewListingMedia(property);
    } catch (organizeError) {
      propertyLogger.error('Failed to organize listing media (non-fatal):', organizeError);
    }

    // The counts as they were right after this listing took its place
    const updatedUser = place.user;

    // Update stats for active listings
    if (propertyData.status === 'active') {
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
