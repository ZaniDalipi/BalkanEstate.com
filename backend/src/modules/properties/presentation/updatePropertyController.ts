import { Request, Response } from 'express';
import { parseAuctionField, refreshEventDates, alertSavers } from '../../visits';
import Property from '../infrastructure/models/Property';
import { IUser } from '../../users/models';
import { notifyListingPublished, notifyPriceChanged } from '../application/listingObservers';
import { recordPriceChange } from '../application/priceHistoryService';
import { sanitizeProperty } from '../domain/responseSanitizer';
import { emitPropertyUpdated } from '../infrastructure/propertySocket';
import { propertyLogger } from '../../../infrastructure/logging/logger';
import { invalidateCache } from '../../../infrastructure/cache/responseCache';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { reassignListingRole, isListingRole } from '../application/listingQuickActionsService';
import { respondIfValidationError } from './propertyValidation';
import { parseSpaceItems, spaceItemTotals } from '../../../shared/listing/spaceItems';
import { fileDraftListingMedia } from '../application/draftListingMedia';
import { ALLOWED_UPDATE_FIELDS, IMMUTABLE_PROPERTY_FIELDS } from '../domain/listingFields';
import { listingNumberProblems } from '../domain/listingNumbers';

// @desc    Update property
// @route   PUT /api/properties/:id
// @access  Private
export const updateProperty = async (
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

    const property = await Property.findById(id);

    if (!property) {
      res.status(404).json({ message: 'Property not found' });
      return;
    }

    // Check ownership
    if (property.sellerId.toString() !== String((req.user as IUser)._id).toString()) {
      res.status(403).json({ message: 'Not authorized to update this property' });
      return;
    }

    const numberProblems = listingNumberProblems(req.body ?? {}, property.toObject() as unknown as Record<string, unknown>);
    if (numberProblems.length > 0) {
      res.status(400).json({ message: 'Validation failed', errors: numberProblems });
      return;
    }

    // Optional auction: undefined = untouched, null = removed, object = set.
    const previousAuctionStart = property.auction?.startsAt;
    const auctionInput = parseAuctionField(req.body.auction, new Date(), previousAuctionStart);
    if (auctionInput.ok === false) {
      res.status(400).json({ message: 'Validation failed', errors: [{ field: 'auction', message: auctionInput.error }] });
      return;
    }
    const spaceItemsInput = parseSpaceItems(req.body.spaceItems);
    if (spaceItemsInput.ok === false) {
      res.status(400).json({ message: 'Validation failed', errors: [{ field: 'spaceItems', message: spaceItemsInput.error }] });
      return;
    }
    if (auctionInput.value === null) {
      property.auction = undefined;
    } else if (auctionInput.value) {
      const sameDate = previousAuctionStart?.getTime() === auctionInput.value.startsAt.getTime();
      // A new date means the day-before reminder is due again.
      property.auction = { ...auctionInput.value, reminderSentAt: sameDate ? property.auction?.reminderSentAt : undefined };
    }
    const auctionIsNew = !!auctionInput.value && previousAuctionStart?.getTime() !== auctionInput.value.startsAt.getTime();

    // IMPORTANT: Protect immutable fields from being changed after creation
    // These fields are set once at creation and should NEVER change:
    // - createdAsRole: Determines if this was posted as private_seller or agent
    // - sellerId: The owner of the listing
    // - createdByName, createdByEmail: Creator identification
    // - createdByAgencyName, createdByLicenseNumber: Agent credentials
    const immutableFields = IMMUTABLE_PROPERTY_FIELDS;

    // Remove immutable fields from update body to prevent tampering
    const updateData = { ...req.body };
    immutableFields.forEach(field => delete updateData[field]);

    // Track price change for alerts
    const previousPrice = property.price;
    const previousStatus = property.status;

    // Log if someone tried to change immutable fields
    const attemptedImmutableChanges = immutableFields.filter(field => req.body[field] !== undefined);
    if (attemptedImmutableChanges.length > 0) {
      propertyLogger.warn(`⚠️ Blocked attempt to change immutable fields: ${attemptedImmutableChanges.join(', ')}`);
    }

    // Debug: Log what images are being received
    propertyLogger.info('🔍 [updateProperty] Received images:', {
      hasImages: updateData.images !== undefined,
      imagesCount: updateData.images?.length || 0,
      existingImagesCount: property.images?.length || 0,
      sampleImage: updateData.images?.[0]?.url?.substring(0, 50)
    });

    // IMPORTANT: Only update fields that are explicitly provided and not undefined
    // This preserves existing data when fields are not included in the update.
    // Derived from the shared create whitelist so the two can no longer drift.
    const fieldsToUpdate = ALLOWED_UPDATE_FIELDS;

    let updatedFields: string[] = [];
    fieldsToUpdate.forEach(field => {
      if (updateData[field] !== undefined) {
        // Skip updating coordinates if they're 0 (invalid) - preserve existing valid coordinates
        if ((field === 'lat' || field === 'lng') && updateData[field] === 0) {
          propertyLogger.info(`⚠️ Skipping ${field} update - value is 0, preserving existing: ${(property as any)[field]}`);
          return;
        }
        (property as any)[field] = updateData[field];
        updatedFields.push(field);
      }
    });

    // Named spaces replace the stored ones, and their counts and areas follow.
    if (spaceItemsInput.value !== undefined) {
      const totals = spaceItemTotals(spaceItemsInput.value);
      property.set('spaceItems', spaceItemsInput.value);
      Object.entries(totals).forEach(([field, value]) => property.set(field, value));
      updatedFields.push('spaceItems', ...Object.keys(totals));
    }

    // A property edited into a luxury villa needs a curation status too.
    // Without this it stays absent, and because the public villa filter uses
    // $nin (which matches missing fields) the villa would go live having never
    // passed through the approval pipeline at all.
    if (property.propertyType === 'luxury-villa' && !property.villaApprovalStatus) {
      property.villaApprovalStatus = 'approved';
      updatedFields.push('villaApprovalStatus');
    }

    // Log coordinates status
    propertyLogger.info(`📍 Property coordinates after update: lat=${property.lat}, lng=${property.lng}`);
    propertyLogger.info(`📝 Updated property ${property._id} fields: ${updatedFields.join(', ') || 'none'}`);

    // Track price reduction for display (originalPrice and priceReducedAt)
    if (updateData.price !== undefined && updateData.price < previousPrice) {
      // Price was reduced - set originalPrice if not already set, update priceReducedAt
      if (!property.originalPrice || property.originalPrice < previousPrice) {
        property.originalPrice = previousPrice;
      }
      property.priceReducedAt = new Date();
      propertyLogger.info(`📉 Price reduced: €${previousPrice} → €${property.price} (original: €${property.originalPrice})`);
    } else if (updateData.price !== undefined && updateData.price > previousPrice) {
      // Price was increased - clear the reduction tracking
      property.originalPrice = undefined;
      property.priceReducedAt = undefined;
      propertyLogger.info(`📈 Price increased: €${previousPrice} → €${property.price} (cleared reduction)`);
    }

    // Photos added while editing were uploaded as drafts — file them under this listing.
    await fileDraftListingMedia(property);

    await property.save();

    if (auctionInput.value !== undefined) {
      await refreshEventDates(property._id);
      if (auctionIsNew && auctionInput.value) {
        alertSavers(property._id, { kind: 'auction', startsAt: auctionInput.value.startsAt, startingPrice: auctionInput.value.startingPrice })
          .catch((err) => propertyLogger.error('Saved-home auction alerts failed:', err));
      }
    }

    // Record price change for alerts if price was updated
    if (updateData.price !== undefined && updateData.price !== previousPrice) {
      await recordPriceChange(String(property._id), property.price, previousPrice);
      propertyLogger.info(`💰 Price changed: €${previousPrice} → €${property.price}`);

      // Trigger instant price change alerts for Pro users (favorites + saved searches)
      if (property.price !== previousPrice) {
        notifyPriceChanged(String(property._id), property.price, previousPrice).catch(err => {
          propertyLogger.error('Error processing instant price change alerts:', err);
        });
      }
    }

    // Trigger instant alerts if property status changed to 'active'
    // This handles the case when a property is published from 'pending' or 'draft'
    if (previousStatus !== 'active' && property.status === 'active') {
      propertyLogger.info(`📢 Property ${property._id} status changed to active - triggering instant alerts`);
      notifyListingPublished(String(property._id)).catch(err => {
        propertyLogger.error('Error processing instant alerts:', err);
      });
    }

    // Populate seller info
    await property.populate('sellerId', 'name email phone avatarUrl avatarOptions gender role agencyName');

    // Emit real-time event for instant updates across all connected clients
    emitPropertyUpdated(String(property._id), property.toObject());

    // Invalidate properties cache so changes appear immediately in search
    invalidateCache('/api/properties');

    res.json({ property });
  } catch (error: any) {
    if (respondIfValidationError(res, error)) return;
    propertyLogger.error('Update property error:', error);
    res.status(500).json({ message: 'Error updating property' });
  }
};

// @desc    Reassign a property's posting role (private seller <-> agent/agency)
// @route   PATCH /api/properties/:id/reassign-role
// @access  Private (owner only)
//
// NOTE: This is the ONE sanctioned way to mutate `createdAsRole` after creation.
// `updateProperty` still treats the role + agency credentials as immutable; moving
// a listing between the "private" and "agency" contexts must go through here so that
// agency credentials and the per-role subscription counters stay consistent.
export const reassignPropertyRole = async (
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

    // Validate the requested target role at the system boundary
    const targetRole: unknown = req.body?.role;
    if (!isListingRole(targetRole)) {
      res.status(400).json({
        message: "Invalid role. Must be 'private_seller' or 'agent'.",
        code: 'INVALID_TARGET_ROLE',
      });
      return;
    }

    const userId = String((req.user as IUser)._id);
    const result = await reassignListingRole(id, userId, targetRole);

    if (result.ok === false) {
      const failures: Record<typeof result.reason, { status: number; message: string; code: string }> = {
        not_found: { status: 404, message: 'Property not found', code: 'PROPERTY_NOT_FOUND' },
        user_not_found: { status: 404, message: 'User not found', code: 'USER_NOT_FOUND' },
        forbidden: { status: 403, message: 'Not authorized to update this property', code: 'NOT_OWNER' },
        external: { status: 400, message: 'Imported listings cannot be reassigned.', code: 'EXTERNAL_LISTING_NOT_REASSIGNABLE' },
        agent_required: { status: 403, message: 'You must be a registered agent to move a listing to an agency.', code: 'AGENT_ROLE_REQUIRED' },
      };
      const failure = failures[result.reason];
      res.status(failure.status).json({ message: failure.message, code: failure.code });
      return;
    }

    // Read the listing back for the response (reading never validates).
    const property = await Property.findById(id).populate(
      'sellerId',
      'name email phone avatarUrl avatarOptions gender role agencyName agencyId licenseNumber'
    );
    if (!property) {
      res.status(404).json({ message: 'Property not found', code: 'PROPERTY_NOT_FOUND' });
      return;
    }

    if (result.changed) {
      propertyLogger.info(`🔁 Property ${id} reassigned: ${result.previousRole} → ${targetRole} by user ${userId}`);
      emitPropertyUpdated(String(property._id), property.toObject());
      invalidateCache('/api/properties');
    }

    res.json({
      property: sanitizeProperty(property.toObject(), 'detail'),
      updatedSubscription: result.subscription,
      // True when the listing already had this role: nothing was written.
      unchanged: !result.changed,
    });
  } catch (error: unknown) {
    propertyLogger.error('Reassign property role error:', error);
    res.status(500).json({ message: 'Error reassigning property role', code: 'REASSIGN_FAILED' });
  }
};
