import { Request, Response } from 'express';
import Property from '../infrastructure/models/Property';
import { User, IUser } from '../../users/models';
import { Agent } from '../../agencies/models';
import { deleteListingMedia } from '../../media';
import { FREE_TIER_LIMITS, PRO_TIER_LIMITS } from '../../billing';
import { archiveDeletedListing, archiveThumbnailPublicId as archiveThumbnailPublicIdOf } from '../application/listingArchiveService';
import { emitPropertyDeleted } from '../infrastructure/propertySocket';
import { propertyLogger } from '../../../infrastructure/logging/logger';
import { invalidateCache } from '../../../infrastructure/cache/responseCache';
import { getObjectIdParam } from '../../../shared/utils/validateParams';

// @desc    Delete property
// @route   DELETE /api/properties/:id
// @access  Private
export const deleteProperty = async (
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
      res.status(403).json({ message: 'Not authorized to delete this property' });
      return;
    }

    // Delete the listing's media from storage, keeping one thumbnail for
    // the archive record below. The retention job clears that thumbnail once
    // the archive is old enough (see mediaRetentionService).
    const archiveThumbnailPublicId = archiveThumbnailPublicIdOf(property);
    try {
      const publicIds = [
        property.imagePublicId,
        property.floorplanPublicId,
        ...(property.images || []).map((img) => img.publicId),
        ...(property.floorplans || []).map((plan) => plan.publicId),
      ].filter((id): id is string => Boolean(id));

      await deleteListingMedia(String(property.sellerId), String(property._id), {
        publicIds,
        keepPublicIds: archiveThumbnailPublicId ? [archiveThumbnailPublicId] : [],
      });
      propertyLogger.info(`✅ Cleaned up media for property ${property._id}`);
    } catch (mediaError: any) {
      propertyLogger.error('⚠️  Error deleting listing images:', mediaError);
      // Continue with property deletion even if media cleanup fails
    }

    // Decrement listing count if property is active or pending
    if (property.status === 'active' || property.status === 'pending' || property.status === 'draft') {
      const user = await User.findById(String(currentUser._id));
      if (user) {
        // Auto-initialize subscription for existing users (migration-safe)
        if (!user.subscription) {
          let tier: 'free' | 'pro' | 'agency_owner' | 'agency_agent' | 'buyer' = 'free';
          let listingsLimit = FREE_TIER_LIMITS.LISTINGS;

          // Sync from proSubscription if exists
          if (user.proSubscription?.isActive) {
            tier = 'pro';
            // Default to yearly limit for legacy subscriptions
            listingsLimit = user.proSubscription.totalListingsLimit || PRO_TIER_LIMITS.YEARLY.LISTINGS;
          }

          // Count existing properties (excluding the one being deleted)
          const existingProperties = await Property.find({
            sellerId: user._id,
            _id: { $ne: property._id },
            status: { $in: ['active', 'pending', 'draft'] }
          });

          user.subscription = {
            tier,
            status: 'active',
            listingsLimit,
            activeListingsCount: existingProperties.length,
            privateSellerCount: existingProperties.filter(p => p.createdAsRole === 'private_seller').length,
            agentCount: existingProperties.filter(p => p.createdAsRole === 'agent').length,
            promotionCoupons: {
              monthly: user.proSubscription?.promotionCoupons?.monthly || 0,
              available: user.proSubscription?.promotionCoupons?.available || 0,
              used: user.proSubscription?.promotionCoupons?.used || 0,
              rollover: 0,
              lastRefresh: new Date(),
            },
            savedSearchesLimit: tier === 'pro' ? -1 : FREE_TIER_LIMITS.SAVED_SEARCHES, // Unlimited for Pro
            totalPaid: 0,
            startDate: user.proSubscription?.startedAt || new Date(),
            expiresAt: user.proSubscription?.expiresAt,
          };
        }

        // Decrement legacy listingsCount (for backwards compatibility)
        if (user.listingsCount > 0) {
          user.listingsCount -= 1;
        }

        // Decrement unified subscription counters based on the property's role
        if (user.subscription.activeListingsCount > 0) {
          user.subscription.activeListingsCount -= 1;
        }

        // Decrement role-specific counter based on how the property was created
        if (property.createdAsRole === 'private_seller' && (user.subscription.privateSellerCount || 0) > 0) {
          user.subscription.privateSellerCount = (user.subscription.privateSellerCount || 0) - 1;
        } else if (property.createdAsRole === 'agent' && (user.subscription.agentCount || 0) > 0) {
          user.subscription.agentCount = (user.subscription.agentCount || 0) - 1;
        }

        await user.save();

        // Update agent activeListings count if user is an agent (legacy Agent collection)
        if (user.role === 'agent') {
          const agent = await Agent.findOne({ userId: user._id });
          if (agent && agent.activeListings > 0) {
            agent.activeListings -= 1;
            await agent.save();
          }
        }
      }
    }

    // Archive the listing before deletion (keep one photo and details)
    await archiveDeletedListing(property, {
      kind: 'owner',
      userId: String(currentUser._id),
      name: currentUser.name,
      email: currentUser.email,
    });

    // Store property ID before deletion for emit
    const deletedPropertyId = String(property._id);

    await property.deleteOne();

    // Emit real-time event for instant updates across all connected clients
    emitPropertyDeleted(deletedPropertyId);

    // Invalidate properties cache so deletion is reflected immediately in search
    invalidateCache('/api/properties');

    // Get updated subscription info to return to frontend
    const updatedUser = await User.findById(String(currentUser._id));
    const updatedSubscription = updatedUser?.subscription ? {
      activeListingsCount: updatedUser.subscription.activeListingsCount,
      privateSellerCount: updatedUser.subscription.privateSellerCount,
      agentCount: updatedUser.subscription.agentCount,
      listingsLimit: updatedUser.subscription.listingsLimit,
      tier: updatedUser.subscription.tier,
    } : null;

    res.json({
      message: 'Property deleted successfully',
      updatedSubscription,
    });
  } catch (error: any) {
    propertyLogger.error('Delete property error:', error);
    res.status(500).json({ message: 'Error deleting property' });
  }
};
