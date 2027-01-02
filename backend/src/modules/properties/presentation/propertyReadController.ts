import { sameId } from '../../../shared/authorization';
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { escapeRegex } from '../../../shared/utils/escapeRegex';
import Property from '../infrastructure/models/Property';
import { User, IUser } from '../../users/models';
import { Agency } from '../../agencies/models';
import { incrementViewCount } from '../../users';
import { sanitizeProperty } from '../domain/responseSanitizer';
import { propertyLogger } from '../../../infrastructure/logging/logger';
import { mayView, type Viewer } from '../domain/visibility';
import { getObjectIdParam } from '../../../shared/utils/validateParams';

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * PROPERTY ROLE SYSTEM - IMPORTANT BUSINESS LOGIC
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Properties are created with a LOCKED role that determines their classification:
 *
 * 1. PRIVATE SELLER (createdAsRole: 'private_seller')
 *    - Non-licensed individual selling their own property
 *    - Free users can only create as private seller (3 listings max)
 *    - Pro users can create as private seller (20 listings total shared with agent)
 *    - Once created as private seller, ALWAYS stays private seller
 *
 * 2. AGENT (createdAsRole: 'agent')
 *    - Licensed real estate professional
 *    - Can be independent or part of an agency
 *    - REQUIRES Pro subscription to post listings
 *    - Once created as agent, ALWAYS stays agent
 *    - Tracks agency name and license number at creation time
 *
 * IMMUTABILITY RULES:
 * - The 'createdAsRole' field is SET ONCE at creation and NEVER changes
 * - Properties posted as private seller stay as private seller forever
 * - Properties posted as agent stay as agent forever
 * - This ensures proper analytics, role separation, and subscription enforcement
 *
 * SUBSCRIPTION LIMITS:
 * - Free users: 3 active listings (private seller only)
 * - Pro users: 20 active listings total (can be split between roles however they want)
 * - Role-specific counters track: privateSellerCount + agentCount = totalListingsCount
 *
 * ═══════════════════════════════════════════════════════════════════════════
 */

// @desc    Get single property
// @route   GET /api/properties/:id
// @access  Public
export const getProperty = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const property = await Property.findById(id).populate(
      'sellerId',
      'name email phone avatarUrl avatarOptions gender role agencyName agencyId agentId licenseNumber'
    );

    if (!property || !mayView(property, req.user as Viewer | undefined)) {
      res.status(404).json({ message: 'Property not found' });
      return;
    }

    // Auto-release expired rental: if rentedUntil date has fully passed (the day after), mark as available
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (
      property.status === 'rented' &&
      property.rentedUntil &&
      new Date(property.rentedUntil) < today
    ) {
      if (property.rentedAt) {
        let monthlyRent = property.price;
        if (property.rentPeriod === 'weekly') monthlyRent = property.price * 4.33;
        else if (property.rentPeriod === 'daily') monthlyRent = property.price * 30;

        await Property.updateOne(
          { _id: property._id },
          { $push: { rentalHistory: {
            startDate: property.rentedAt,
            endDate: property.rentedUntil,
            monthlyRent,
            ...(property.currentTenantName && { tenantName: property.currentTenantName }),
            ...(property.currentRentalNotes && { notes: property.currentRentalNotes }),
          } } }
        );
      }

      await Property.updateOne(
        { _id: property._id },
        {
          $set: { status: 'active', availableFrom: new Date() },
          $unset: { rentedAt: 1, rentedUntil: 1, currentTenantName: 1, currentRentalNotes: 1 },
        }
      );

      await User.updateOne({ _id: property.sellerId }, { $inc: { listingsCount: 1 } });

      // Reload the now-active property
      const refreshed = await Property.findById(id).populate(
        'sellerId',
        'name email phone avatarUrl avatarOptions gender role agencyName agencyId licenseNumber'
      );
      if (!refreshed) {
        res.status(404).json({ message: 'Property not found' });
        return;
      }

      await Property.updateOne({ _id: refreshed._id }, { $inc: { views: 1 } });
      refreshed.views += 1;
      await incrementViewCount(String(refreshed.sellerId._id || refreshed.sellerId));

      let enrichedProperty = refreshed.toObject();
      const seller = enrichedProperty.sellerId as any;
      if (seller?.agencyId) {
        const agency = await Agency.findById(seller.agencyId, { logo: 1 }).lean();
        if (agency) seller.agencyLogo = agency.logo;
      }

      res.json({ property: sanitizeProperty(enrichedProperty, 'detail', { forOwner: sameId(seller?._id, (req.user as IUser | undefined)?._id) }) });
      return;
    }

    // Increment views on property. Use a targeted update rather than
    // property.save() so this read path never fails full-document schema
    // validation for legacy/feed-imported documents that may be missing
    // fields the ingest upsert doesn't validate (e.g. address/city/country).
    //
    // Requests from the frontend's server-side renderer (a crawler fetching
    // the page, flagged with x-be-prerender) are not views by a person.
    if (req.get('x-be-prerender') !== '1') {
      await Property.updateOne({ _id: property._id }, { $inc: { views: 1 } });
      property.views += 1;

      // Update seller's stats in real-time
      await incrementViewCount(String(property.sellerId._id || property.sellerId));
    }

    // Enrich property with agency logo if seller is an agent
    let enrichedProperty = property.toObject();
    const seller = enrichedProperty.sellerId as any;
    if (seller?.agencyId) {
      const agency = await Agency.findById(seller.agencyId, { logo: 1 }).lean();
      if (agency) {
        seller.agencyLogo = agency.logo;
      }
    }

    // Sanitize: detail context keeps phone for "Call Seller" button, strips email/license
    res.json({ property: sanitizeProperty(enrichedProperty, 'detail', { forOwner: sameId(seller?._id, (req.user as IUser | undefined)?._id) }) });
  } catch (error: any) {
    propertyLogger.error('Get property error:', error);
    res.status(500).json({ message: 'Error fetching property' });
  }
};

// @desc    Get user's properties
// @route   GET /api/properties/my-listings
// @access  Private
export const getMyListings = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const userId = String((req.user as IUser)._id);

    // Get the role filter from query parameters (optional)
    // If provided, only show listings created with that specific role
    const roleFilter = req.query.role as string | undefined;

    // Build query: always filter by sellerId, optionally filter by createdAsRole
    const query: any = { sellerId: userId };

    if (roleFilter && (roleFilter === 'agent' || roleFilter === 'private_seller')) {
      query.createdAsRole = roleFilter;
      propertyLogger.info(`📋 Fetching listings for user ${userId} created as ${roleFilter}`);
    } else {
      propertyLogger.info(`📋 Fetching all listings for user ${userId}`);
    }

    const sellerFields = 'name email phone avatarUrl avatarOptions gender role agencyName';

    // Paginated mode (opt-in via ?limit=): the My Listings page loads listings in
    // chunks as the user scrolls instead of pulling every listing at once.
    // Filtering, search and ordering happen here so each chunk is correct.
    if (req.query.limit !== undefined) {
      const limit = Math.min(Math.max(parseInt(String(req.query.limit), 10) || 20, 1), 200);
      const offset = Math.max(parseInt(String(req.query.offset), 10) || 0, 0);

      const baseMatch: Record<string, unknown> = { sellerId: new mongoose.Types.ObjectId(userId) };
      const match: Record<string, unknown> = { ...baseMatch };
      if (query.createdAsRole) match.createdAsRole = query.createdAsRole;

      const status = req.query.status as string | undefined;
      if (status && ['active', 'pending', 'sold', 'rented', 'draft'].includes(status)) {
        match.status = status;
      }

      const listingType = req.query.listingType as string | undefined;
      if (listingType === 'rent') {
        match.listingType = 'rent';
      } else if (listingType === 'sale') {
        // Legacy listings without a listingType are sales
        match.listingType = { $ne: 'rent' };
      }

      const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
      if (search) {
        const regex = new RegExp(escapeRegex(search), 'i');
        match.$or = [{ propertyId: regex }, { title: regex }, { address: regex }, { city: regex }];
      }

      // Same ordering as the UI: status group first, then most recently renewed/created
      const [{ page, total }] = await Property.aggregate<{
        page: { _id: mongoose.Types.ObjectId }[];
        total: { n: number }[];
      }>([
        { $match: match },
        {
          $facet: {
            page: [
              {
                $addFields: {
                  _statusOrder: {
                    $switch: {
                      branches: [
                        { case: { $eq: ['$status', 'active'] }, then: 1 },
                        { case: { $eq: ['$status', 'pending'] }, then: 2 },
                        { case: { $eq: ['$status', 'rented'] }, then: 3 },
                        { case: { $eq: ['$status', 'draft'] }, then: 4 },
                        { case: { $eq: ['$status', 'sold'] }, then: 5 },
                      ],
                      default: 6,
                    },
                  },
                  _sortTime: { $max: [{ $ifNull: ['$lastRenewed', new Date(0)] }, { $ifNull: ['$createdAt', new Date(0)] }] },
                },
              },
              { $sort: { _statusOrder: 1, _sortTime: -1, _id: -1 } },
              { $skip: offset },
              { $limit: limit },
              { $project: { _id: 1 } },
            ],
            total: [{ $count: 'n' }],
          },
        },
      ]);

      const ids = page.map(d => d._id);
      const docs = ids.length
        ? await Property.find({ _id: { $in: ids } }).populate('sellerId', sellerFields)
        : [];
      const byId = new Map(docs.map(d => [String(d._id), d]));
      const ordered = ids
        .map(id => byId.get(String(id)))
        .filter((d): d is (typeof docs)[number] => d !== undefined);
      const totalCount = total[0]?.n || 0;

      // Tab/filter counts across all of the user's listings (first chunk only)
      let counts: Record<string, number> | undefined;
      if (offset === 0) {
        const [c] = await Property.aggregate<{ all: number; rent: number; private_seller: number; agent: number }>([
          { $match: baseMatch },
          {
            $group: {
              _id: null,
              all: { $sum: 1 },
              rent: { $sum: { $cond: [{ $eq: ['$listingType', 'rent'] }, 1, 0] } },
              private_seller: { $sum: { $cond: [{ $eq: ['$createdAsRole', 'private_seller'] }, 1, 0] } },
              agent: { $sum: { $cond: [{ $eq: ['$createdAsRole', 'agent'] }, 1, 0] } },
            },
          },
        ]);
        counts = {
          all: c?.all || 0,
          sale: (c?.all || 0) - (c?.rent || 0),
          rent: c?.rent || 0,
          private_seller: c?.private_seller || 0,
          agent: c?.agent || 0,
        };
      }

      res.json({
        properties: ordered.map(p => sanitizeProperty(p.toObject(), 'list')),
        pagination: { offset, limit, total: totalCount, hasMore: offset + ordered.length < totalCount },
        ...(counts && { counts }),
      });
      return;
    }

    const properties = await Property.find(query)
      .populate('sellerId', sellerFields)
      .sort({ lastRenewed: -1, createdAt: -1 }); // Renewed listings appear first

    propertyLogger.info(`✅ Found ${properties.length} listings`);
    // Sanitize: strip PII even for own listings (frontend doesn't need it in list view)
    const sanitizedProperties = properties.map(p => sanitizeProperty(p.toObject ? p.toObject() : p, 'list'));
    res.json({ properties: sanitizedProperties });
  } catch (error: any) {
    propertyLogger.error('Get my listings error:', error);
    res.status(500).json({ message: 'Error fetching listings' });
  }
};
