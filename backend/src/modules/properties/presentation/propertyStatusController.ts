import { Request, Response } from 'express';
import Property from '../infrastructure/models/Property';
import { User, IUser } from '../../users/models';
import { Agent } from '../../agencies/models';
import SalesHistory from '../infrastructure/models/SalesHistory';
import { updateSoldStats } from '../../users';
import ArchivedListing from '../infrastructure/models/ArchivedListing';
import { propertyLogger } from '../../../infrastructure/logging/logger';
import { invalidateCache } from '../../../infrastructure/cache/responseCache';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { renewListing, RENEW_COOLDOWN_HOURS } from '../application/listingQuickActionsService';

// @desc    Mark property as sold
// @route   PATCH /api/properties/:id/mark-sold
// @access  Private
export const markAsSold = async (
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
    const currentUser = req.user as IUser;
    if (property.sellerId.toString() !== String(currentUser._id).toString()) {
      res.status(403).json({ message: 'Not authorized to update this property' });
      return;
    }

    // Decrement listing count if property was active
    if (property.status === 'active' || property.status === 'pending') {
      const user = await User.findById(String(currentUser._id));
      if (user && user.listingsCount > 0) {
        user.listingsCount -= 1;
        await user.save({ validateModifiedOnly: true });

        // Update agent stats if user is an agent
        if (user.role === 'agent') {
          const agent = await Agent.findOne({ userId: user._id });
          if (agent) {
            // Decrement active listings
            if (agent.activeListings > 0) {
              agent.activeListings -= 1;
            }
            // Increment total sales and sales value
            agent.totalSales += 1;
            agent.totalSalesValue += property.price || 0;
            await agent.save();
          }
        }
      }
    }

    const soldDate = new Date();
    property.status = 'sold';
    property.soldAt = soldDate;
    // Only the fields changed here are validated: an older listing that no
    // longer passes today's full validation can still be marked as sold.
    await property.save({ validateModifiedOnly: true });

    // Update seller's sold statistics in real-time
    await updateSoldStats(String(currentUser._id), property.price || 0);

    // Create sales history record
    const user = await User.findById(String(currentUser._id));
    if (user) {
      const daysOnMarket = Math.floor((soldDate.getTime() - property.createdAt.getTime()) / (1000 * 60 * 60 * 24));

      // The listing is already sold at this point. Its sale record is kept for
      // statistics; failing to write one (an older listing with missing
      // details) must not turn a successful sale into a server error.
      try {
        await SalesHistory.create({
        sellerId: user._id,
        sellerName: user.name,
        sellerEmail: user.email,
        sellerRole: user.role,
        propertyId: property._id,
        propertyAddress: property.address,
        propertyCity: property.city,
        propertyCountry: property.country,
        propertyType: property.propertyType,
        salePrice: property.price || 0,
        currency: 'EUR', // Default currency
        soldAt: soldDate,
        beds: property.beds,
        baths: property.baths,
        sqft: property.sqft,
        totalViews: property.views || 0,
        totalSaves: property.saves || 0,
        daysOnMarket,
        });
        propertyLogger.info(`📊 Sales history record created for property ${property._id}`);
      } catch (historyError: unknown) {
        propertyLogger.error('Failed to create sales history record (non-fatal):', historyError);
      }

      // Archive the sold listing (keep one photo and details)
      try {
        await ArchivedListing.create({
          originalPropertyId: property._id,
          sellerId: property.sellerId,
          sellerName: property.createdByName || user.name,
          sellerEmail: property.createdByEmail || user.email,
          createdAsRole: property.createdAsRole || 'private_seller',
          createdByAgencyName: property.createdByAgencyName,
          createdByAgencyId: property.createdByAgencyId,
          archiveReason: 'sold',
          archivedAt: soldDate,
          title: property.title,
          listingType: property.listingType || 'sale',
          status: 'sold',
          price: property.price,
          address: property.address,
          city: property.city,
          country: property.country,
          propertyType: property.propertyType,
          beds: property.beds,
          baths: property.baths,
          livingRooms: property.livingRooms,
          sqft: property.sqft,
          yearBuilt: property.yearBuilt,
          description: property.description,
          thumbnailUrl: property.imageUrl || (property.images?.[0]?.url),
          thumbnailPublicId: property.imagePublicId || (property.images?.[0]?.publicId),
          soldAt: soldDate,
          salePrice: property.price || 0,
          totalViews: (property as any).views || 0,
          totalSaves: (property as any).saves || 0,
          daysOnMarket,
          originalCreatedAt: property.createdAt,
        });
        propertyLogger.info(`📦 Archived sold listing ${property._id}`);
      } catch (archiveError: any) {
        propertyLogger.error('⚠️  Error archiving sold listing:', archiveError);
      }
    }

    // Invalidate properties cache so sold status appears immediately in search
    invalidateCache('/api/properties');

    res.json({ property });
  } catch (error: any) {
    propertyLogger.error('Mark as sold error:', error);
    res.status(500).json({ message: 'Error marking property as sold' });
  }
};

// @desc    Mark rental property as rented
// @route   PATCH /api/properties/:id/mark-rented
// @access  Private
export const markAsRented = async (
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
    const currentUser = req.user as IUser;
    if (property.sellerId.toString() !== String(currentUser._id).toString()) {
      res.status(403).json({ message: 'Not authorized to update this property' });
      return;
    }

    if (property.listingType !== 'rent') {
      res.status(400).json({ message: 'Only rental properties can be marked as rented' });
      return;
    }

    // Validate the optional end date before anything is changed
    const rentedUntil = req.body?.rentedUntil ? new Date(req.body.rentedUntil) : null;
    if (rentedUntil && Number.isNaN(rentedUntil.getTime())) {
      res.status(400).json({ message: 'The rented-until date is not a valid date.', code: 'INVALID_RENTED_UNTIL' });
      return;
    }

    // Decrement listing count if property was active
    if (property.status === 'active' || property.status === 'pending') {
      const user = await User.findById(String(currentUser._id));
      if (user && user.listingsCount > 0) {
        user.listingsCount -= 1;
        await user.save({ validateModifiedOnly: true });
      }
    }

    const rentedDate = new Date();
    property.status = 'rented';
    property.rentedAt = rentedDate;

    // Accept optional rentedUntil date from request body
    if (req.body?.rentedUntil) {
      property.rentedUntil = rentedUntil as Date;
    }

    // Store optional tenant info (private, owner-only)
    if (req.body?.tenantName) {
      property.currentTenantName = req.body.tenantName;
    }
    if (req.body?.notes) {
      property.currentRentalNotes = req.body.notes;
    }

    await property.save({ validateModifiedOnly: true });

    // Archive the rented listing (keep one photo and details)
    try {
      const daysOnMarket = Math.floor((rentedDate.getTime() - property.createdAt.getTime()) / (1000 * 60 * 60 * 24));
      await ArchivedListing.create({
        originalPropertyId: property._id,
        sellerId: property.sellerId,
        sellerName: property.createdByName || '',
        sellerEmail: property.createdByEmail || '',
        createdAsRole: property.createdAsRole || 'private_seller',
        createdByAgencyName: property.createdByAgencyName,
        createdByAgencyId: property.createdByAgencyId,
        archiveReason: 'rented',
        archivedAt: rentedDate,
        title: property.title,
        listingType: property.listingType || 'rent',
        status: 'rented',
        price: property.price,
        address: property.address,
        city: property.city,
        country: property.country,
        propertyType: property.propertyType,
        beds: property.beds,
        baths: property.baths,
        livingRooms: property.livingRooms,
        sqft: property.sqft,
        yearBuilt: property.yearBuilt,
        description: property.description,
        thumbnailUrl: property.imageUrl || (property.images?.[0]?.url),
        thumbnailPublicId: property.imagePublicId || (property.images?.[0]?.publicId),
        rentedAt: rentedDate,
        totalViews: (property as any).views || 0,
        totalSaves: (property as any).saves || 0,
        daysOnMarket,
        originalCreatedAt: property.createdAt,
      });
      propertyLogger.info(`📦 Archived rented listing ${property._id}`);
    } catch (archiveError: any) {
      propertyLogger.error('⚠️  Error archiving rented listing:', archiveError);
    }

    // Invalidate properties cache
    invalidateCache('/api/properties');

    res.json({ property });
  } catch (error: any) {
    propertyLogger.error('Mark as rented error:', error);
    res.status(500).json({ message: 'Error marking property as rented' });
  }
};

// @desc    Mark rented property as available again
// @route   PATCH /api/properties/:id/mark-available
// @access  Private
export const markAsAvailable = async (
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

    const currentUser = req.user as IUser;
    if (property.sellerId.toString() !== String(currentUser._id).toString()) {
      res.status(403).json({ message: 'Not authorized to update this property' });
      return;
    }

    if (property.status !== 'rented') {
      res.status(400).json({ message: 'Only rented properties can be marked as available' });
      return;
    }

    // Increment listing count back
    const user = await User.findById(String(currentUser._id));
    if (user) {
      user.listingsCount += 1;
      await user.save({ validateModifiedOnly: true });
    }

    // Save current rental period to history before clearing
    if (property.rentedAt) {
      const endDate = new Date();
      // Calculate monthly rent equivalent for history
      let monthlyRent = property.price;
      if (property.rentPeriod === 'weekly') monthlyRent = property.price * 4.33;
      else if (property.rentPeriod === 'daily') monthlyRent = property.price * 30;

      await Property.updateOne(
        { _id: property._id },
        {
          $push: {
            rentalHistory: {
              startDate: property.rentedAt,
              endDate,
              monthlyRent,
              ...(property.currentTenantName && { tenantName: property.currentTenantName }),
              ...(property.currentRentalNotes && { notes: property.currentRentalNotes }),
            },
          },
        }
      );
    }

    // Set availableFrom
    const newAvailableFrom = req.body?.availableFrom ? new Date(req.body.availableFrom) : new Date();

    // Use updateOne with $set and $unset to properly clear fields
    await Property.updateOne(
      { _id: property._id },
      {
        $set: {
          status: 'active',
          availableFrom: newAvailableFrom,
        },
        $unset: {
          rentedAt: 1,
          rentedUntil: 1,
          currentTenantName: 1,
          currentRentalNotes: 1,
        },
      }
    );

    // Reload the property to return fresh data
    const updatedProperty = await Property.findById(property._id);

    // Invalidate properties cache
    invalidateCache('/api/properties');

    res.json({ property: updatedProperty });
  } catch (error: any) {
    propertyLogger.error('Mark as available error:', error);
    res.status(500).json({ message: 'Error marking property as available' });
  }
};

// @desc    Renew property listing (puts listing at top, once per 24 hours)
// @route   PATCH /api/properties/:id/renew
// @access  Private
export const renewProperty = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const result = await renewListing(id, String((req.user as IUser)._id));

    if (result.ok === false) {
      if (result.reason === 'cooldown') {
        res.status(429).json({
          message: `You can only renew once every ${RENEW_COOLDOWN_HOURS} hours`,
          code: 'RENEWAL_COOLDOWN',
          canRenewAt: result.cooldown.canRenewAt.toISOString(),
          hoursRemaining: result.cooldown.hoursRemaining,
          minutesRemaining: result.cooldown.minutesRemaining,
          lastRenewed: result.lastRenewed,
        });
      } else if (result.reason === 'not_found') {
        res.status(404).json({ message: 'Property not found', code: 'PROPERTY_NOT_FOUND' });
      } else {
        res.status(403).json({ message: 'Not authorized to renew this property', code: 'NOT_OWNER' });
      }
      return;
    }

    propertyLogger.info('✅ Property renewed:', id, 'lastRenewed:', result.lastRenewed.toISOString());

    // Invalidate properties cache so renewed position is reflected immediately
    invalidateCache('/api/properties');

    res.json({
      success: true,
      message: 'Property renewed successfully! It will appear at the top of search results.',
      lastRenewed: result.lastRenewed.toISOString(),
      canRenewAt: result.canRenewAt.toISOString(),
    });
  } catch (error: unknown) {
    propertyLogger.error('Renew property error:', error);
    res.status(500).json({ message: 'Error renewing property', code: 'RENEW_FAILED' });
  }
};
