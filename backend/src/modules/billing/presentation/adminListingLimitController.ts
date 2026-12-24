import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Subscription from '../infrastructure/models/Subscription';
import SubscriptionEvent from '../infrastructure/models/SubscriptionEvent';
import { User } from '../../users/models';
import { Agency } from '../../agencies/models';
import Product from '../infrastructure/models/Product';
import { adminLogger } from '../../../infrastructure/logging/logger';
import { invalidateCache } from '../../../infrastructure/cache/responseCache';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { createNotificationWithPush } from '../../notifications';

/**
 * @desc    Directly adjust a user's active listing limit (admin override)
 * @route   PATCH /api/admin/subscriptions/listing-limit/:userId
 * @access  Admin
 */
export const adjustListingLimit = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getObjectIdParam(req, res, 'userId');
    if (!userId) return;
    const { listingsLimit, reason, sendNotification } = req.body;

    if (listingsLimit === undefined || listingsLimit === null || Number(listingsLimit) < 0) {
      res.status(400).json({ message: 'listingsLimit must be a non-negative number' });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const newLimit = Number(listingsLimit);
    const oldLimit = user.subscription?.listingsLimit ?? 0;

    // Update unified subscription object — initialize if missing
    if (!user.subscription) {
      user.subscription = {
        tier: 'free',
        status: 'active',
        listingsLimit: newLimit,
        activeListingsCount: 0,
      } as any;
    } else {
      user.subscription.listingsLimit = newLimit;
    }
    user.markModified('subscription');

    // Sync activeListingsLimit (the field actually checked for listing creation)
    user.activeListingsLimit = newLimit;

    // Also update proSubscription if it exists
    if (user.proSubscription) {
      user.proSubscription.totalListingsLimit = newLimit;
      user.markModified('proSubscription');
    }

    // Also update legacy freeSubscription field if it exists
    if (user.freeSubscription) {
      user.freeSubscription.listingsLimit = newLimit;
      user.markModified('freeSubscription');
    }

    await user.save();

    // Audit trail (use userId as subscriptionId — no separate subscription doc for individual users)
    await SubscriptionEvent.create({
      subscriptionId: userId,
      userId,
      eventType: 'subscription_updated',
      store: 'web',
      metadata: {
        action: 'admin_listing_limit_override',
        newListingsLimit: newLimit,
        adminUserId: (req as any).user?._id,
        reason: reason || 'Admin manual override',
      },
    });

    invalidateCache('/api/agents');
    invalidateCache('/api/properties');

    adminLogger.info(`[Admin] Listing limit for user ${userId} set to ${newLimit} by admin ${(req as any).user?._id}`);

    // Invalidate user caches so they get fresh data on next request
    invalidateCache(`/api/auth/me/${userId}`);
    invalidateCache(`/api/users/${userId}`);

    // Send notification to user about listing limit increase (if enabled)
    if (sendNotification !== false) {
      await createNotificationWithPush({
        userId,
        type: 'listing_limit_increased',
        title: 'Listing Limit Increased',
        message: `Your monthly listing limit has been increased to ${newLimit} listings. You can now create more listings this month!`,
        icon: 'check-circle',
        priority: 'high',
        data: {
          newLimit,
          previousLimit: oldLimit,
          actionUrl: '/account/listings',
        },
      }).catch((err) => {
        adminLogger.error(`[Admin] Failed to send notification for listing limit increase:`, err);
      });
    }

    res.json({
      success: true,
      message: `Listing limit updated to ${newLimit} for ${user.email}`,
      listingsLimit: newLimit,
      userId: user._id,
      email: user.email,
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error adjusting listing limit:', error);
    res.status(500).json({ message: 'Error adjusting listing limit' });
  }
};

/**
 * @desc    Adjust listing limit for an agency and propagate to all its agents
 * @route   PATCH /api/admin/agencies/:agencyId/listing-limit
 * @access  Admin
 */
export const adjustAgencyListingLimit = async (req: Request, res: Response): Promise<void> => {
  try {
    const agencyId = getObjectIdParam(req, res, 'agencyId');
    if (!agencyId) return;
    const { listingsLimit, reason } = req.body;

    if (listingsLimit === undefined || listingsLimit === null || Number(listingsLimit) < 0) {
      res.status(400).json({ message: 'listingsLimit must be a non-negative number' });
      return;
    }

    const agency = await Agency.findById(agencyId);
    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    const newLimit = Number(listingsLimit);

    // Update agency subscription listingsLimit
    (agency.subscription as any).listingsLimit = newLimit;
    agency.markModified('subscription');
    await agency.save();

    // Propagate to the agency owner
    const owner = await User.findById(agency.ownerId);
    let ownerUpdated = false;
    if (owner) {
      if (!owner.subscription) {
        owner.subscription = {
          tier: 'agency_owner',
          status: 'active',
          listingsLimit: newLimit,
          activeListingsCount: 0,
        } as any;
      } else {
        owner.subscription.listingsLimit = newLimit;
      }
      owner.markModified('subscription');
      await owner.save();
      ownerUpdated = true;
    }

    // Propagate to all agents in the agency
    const agentIds = agency.agents || [];
    let agentsUpdated = 0;
    if (agentIds.length > 0) {
      const result = await User.updateMany(
        { _id: { $in: agentIds } },
        { $set: { 'subscription.listingsLimit': newLimit } }
      );
      agentsUpdated = result.modifiedCount;
    }

    // Audit trail
    await SubscriptionEvent.create({
      subscriptionId: agency._id,
      userId: agency.ownerId,
      eventType: 'subscription_updated',
      store: 'web',
      metadata: {
        action: 'admin_agency_listing_limit_override',
        newListingsLimit: newLimit,
        adminUserId: (req as any).user?._id,
        reason: reason || 'Admin manual override',
        agencyId: String(agency._id),
        agencyName: agency.name,
        ownerUpdated,
        agentsUpdated,
      },
    });

    invalidateCache('/api/agents');
    invalidateCache('/api/properties');

    adminLogger.info(`[Admin] Agency listing limit for ${agency.name} (${agencyId}) set to ${newLimit} by admin ${(req as any).user?._id} — owner: ${ownerUpdated}, agents: ${agentsUpdated}`);

    res.json({
      success: true,
      message: `Listing limit updated to ${newLimit} for agency "${agency.name}" (owner + ${agentsUpdated} agents updated)`,
      listingsLimit: newLimit,
      agencyId: agency._id,
      agencyName: agency.name,
      ownerUpdated,
      agentsUpdated,
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error adjusting agency listing limit:', error);
    res.status(500).json({ message: 'Error adjusting agency listing limit' });
  }
};

/**
 * @desc    Manually trigger subscription renewal (for testing carryover)
 * @route   POST /api/admin/subscriptions/trigger-renewal/:userId
 * @access  Admin
 */
export const triggerSubscriptionRenewal = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getObjectIdParam(req, res, 'userId');
    if (!userId) return;

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    if (!user.subscription) {
      res.status(400).json({ message: 'User has no subscription' });
      return;
    }

    const subscription = await Subscription.findOne({
      userId,
      status: { $in: ['active', 'grace', 'pending_cancellation'] },
    });

    if (!subscription) {
      res.status(404).json({ message: 'No active subscription found' });
      return;
    }

    const product = await Product.findOne({ productId: subscription.productId });
    if (!product) {
      res.status(404).json({ message: `Product not found: ${subscription.productId}` });
      return;
    }

    // Calculate new expiration date
    const newExpirationDate = new Date();
    if (product.billingPeriod === 'yearly') {
      newExpirationDate.setFullYear(newExpirationDate.getFullYear() + 1);
    } else {
      newExpirationDate.setMonth(newExpirationDate.getMonth() + 1);
    }

    // Update subscription
    subscription.expirationDate = newExpirationDate;
    subscription.renewalDate = newExpirationDate;
    subscription.status = 'active';
    subscription.autoRenewing = true;
    subscription.lastUpdated = new Date();
    await subscription.save();

    // Reset monthly counter on renewal
    user.subscription.listingsCreatedThisMonth = 0;
    user.subscription.monthResetDate = new Date();

    user.markModified('subscription');
    await user.save();

    // Fetch updated user
    const updatedUser = await User.findById(userId).lean();

    res.json({
      success: true,
      message: 'Subscription renewal triggered successfully',
      subscription: {
        expirationDate: subscription.expirationDate,
        status: subscription.status,
      },
      monthlyListing: {
        listingsCreatedThisMonth: updatedUser?.subscription?.listingsCreatedThisMonth ?? 0,
        monthResetDate: updatedUser?.subscription?.monthResetDate ?? null,
      },
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error triggering renewal:', error);
    res.status(500).json({ message: 'Error triggering renewal', error: error.message });
  }
};

/**
 * @desc    Update monthly listing fields directly (for testing)
 * @route   PATCH /api/admin/subscriptions/monthly-listing/:userId
 * @access  Admin
 */
export const updateCarryoverFields = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getObjectIdParam(req, res, 'userId');
    if (!userId) return;

    const {
      listingsCreatedThisMonth,
      monthResetDate,
    } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    if (!user.subscription) {
      res.status(400).json({ message: 'User has no subscription' });
      return;
    }

    // Update only provided fields
    if (listingsCreatedThisMonth !== undefined) {
      user.subscription.listingsCreatedThisMonth = listingsCreatedThisMonth;
    }
    if (monthResetDate !== undefined) {
      user.subscription.monthResetDate = new Date(monthResetDate);
    }

    user.markModified('subscription');
    await user.save();

    res.json({
      success: true,
      message: 'Monthly listing fields updated',
      monthlyListing: {
        listingsCreatedThisMonth: user.subscription?.listingsCreatedThisMonth ?? 0,
        monthResetDate: user.subscription?.monthResetDate ?? null,
      },
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error updating monthly listing fields:', error);
    res.status(500).json({ message: 'Error updating monthly listing fields' });
  }
};

/**
 * @desc    Update user's monthly listing counter
 * @route   PATCH /api/admin/users/:userId/listing-counter
 * @access  Admin
 * @body    { listingsCreatedThisMonth: number, resetMonth: boolean }
 */
/**
 * @desc    Update user's monthly listing counter
 * @route   PATCH /api/admin/users/:userId/listing-counter
 * @access  Admin
 * @body    { listingsCreatedThisMonth: number, resetMonth: boolean }
 *
 * IMPORTANT: Only explicit value changes are allowed. No automatic resets.
 * If resetMonth is true, monthResetDate is updated to current date.
 * Changes are reflected immediately in database and cached invalidated.
 */
export const updateUserListingCounter = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const { listingsCreatedThisMonth, resetMonth } = req.body;

    // ===== VALIDATION =====
    // 1. Validate userId format
    const userIdStr = typeof userId === 'string' ? userId : String(userId);
    if (!userIdStr || !mongoose.Types.ObjectId.isValid(userIdStr)) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID format',
      });
      return;
    }

    // 2. Validate listingsCreatedThisMonth
    if (typeof listingsCreatedThisMonth !== 'number') {
      res.status(400).json({
        success: false,
        message: 'listingsCreatedThisMonth must be a number',
      });
      return;
    }

    if (!Number.isInteger(listingsCreatedThisMonth)) {
      res.status(400).json({
        success: false,
        message: 'listingsCreatedThisMonth must be a whole number',
      });
      return;
    }

    if (listingsCreatedThisMonth < 0) {
      res.status(400).json({
        success: false,
        message: 'listingsCreatedThisMonth cannot be negative',
      });
      return;
    }

    if (listingsCreatedThisMonth > 999) {
      res.status(400).json({
        success: false,
        message: 'listingsCreatedThisMonth cannot exceed 999',
      });
      return;
    }

    // 3. Validate resetMonth flag
    if (typeof resetMonth !== 'boolean' && resetMonth !== undefined) {
      res.status(400).json({
        success: false,
        message: 'resetMonth must be a boolean',
      });
      return;
    }

    // ===== FETCH USER =====
    const user = await User.findById(userIdStr);
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    // ===== CHECK FOR CHANGES =====
    const currentCounter = user.subscription?.listingsCreatedThisMonth ?? 0;
    const hasCounterChanged = listingsCreatedThisMonth !== currentCounter;
    const hasResetRequested = resetMonth === true;

    if (!hasCounterChanged && !hasResetRequested) {
      res.status(400).json({
        success: false,
        message: 'No changes to apply. Counter and reset flag are the same.',
      });
      return;
    }

    // ===== BUILD UPDATE OBJECT =====
    const updateData: Record<string, any> = {};

    if (hasCounterChanged) {
      updateData['subscription.listingsCreatedThisMonth'] = Math.floor(listingsCreatedThisMonth);
    }

    if (hasResetRequested) {
      updateData['subscription.monthResetDate'] = new Date();
    }

    // ===== UPDATE DATABASE =====
    const updatedUser = await User.findByIdAndUpdate(
      userIdStr,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      res.status(500).json({
        success: false,
        message: 'Failed to update user',
      });
      return;
    }

    // ===== INVALIDATE CACHE =====
    invalidateCache(`/api/auth/me/${userIdStr}`);
    invalidateCache(`/api/auth/user/${userIdStr}`);
    invalidateCache('/api/admin/subscriptions');

    // ===== AUDIT LOG =====
    adminLogger.info('[Admin] Updated user listing counter', {
      adminId: (req.user as any)?._id,
      adminEmail: (req.user as any)?.email,
      userId: userIdStr,
      userEmail: user.email,
      changes: {
        counterChanged: hasCounterChanged,
        previousCounter: currentCounter,
        newCounter: listingsCreatedThisMonth,
        resetMonthDate: hasResetRequested,
      },
      timestamp: new Date().toISOString(),
    });

    // ===== RETURN SUCCESS RESPONSE =====
    res.status(200).json({
      success: true,
      message: 'Listing counter updated successfully',
      user: {
        id: String(updatedUser._id),
        email: updatedUser.email,
        name: updatedUser.name,
        subscription: {
          tier: updatedUser.subscription?.tier,
          listingsCreatedThisMonth: updatedUser.subscription?.listingsCreatedThisMonth || 0,
          monthResetDate: updatedUser.subscription?.monthResetDate,
          listingsLimit: updatedUser.subscription?.listingsLimit,
          activeListingsCount: updatedUser.subscription?.activeListingsCount,
        },
      },
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error updating user listing counter', {
      userId: req.params.userId,
      error: error.message,
      stack: error.stack,
    });
    res.status(500).json({
      success: false,
      message: 'Error updating listing counter: ' + (error.message || 'Unknown error'),
    });
  }
};
