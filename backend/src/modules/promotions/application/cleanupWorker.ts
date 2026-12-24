/**
 * Cleanup Worker
 * Deactivates expired promotions and updates property status
 */

import Promotion from '../infrastructure/models/Promotion';
import { Property } from '../../properties/models';
import { cronLogger } from '../../../infrastructure/logging/logger';

/**
 * Deactivate expired promotions and update property status
 */
export const deactivateExpiredPromotions = async (): Promise<void> => {
  try {
    cronLogger.info('[CleanupWorker] Starting expired promotion cleanup...');

    const now = new Date();

    // Find all active promotions that have expired
    // Skip promotions with pending auto-extend (give them extra time to complete payment)
    const expiredPromotions = await Promotion.find({
      isActive: true,
      endDate: { $lt: now },
      $or: [
        { autoExtendStatus: { $ne: 'pending' } },
        {
          autoExtendStatus: 'pending',
          // If pending for more than 48 hours past expiry, deactivate anyway
          endDate: { $lt: new Date(now.getTime() - 48 * 60 * 60 * 1000) }
        }
      ]
    });

    if (expiredPromotions.length === 0) {
      cronLogger.info('[CleanupWorker] No expired promotions found');
      return;
    }

    cronLogger.info(`[CleanupWorker] Found ${expiredPromotions.length} expired promotions`);

    let deactivatedCount = 0;

    for (const promotion of expiredPromotions) {
      try {
        promotion.isActive = false;
        await promotion.save();

        const property = await Property.findById(promotion.propertyId);
        if (property && property.isPromoted) {
          property.isPromoted = false;
          property.promotionTier = undefined;
          property.hasUrgentBadge = false;
          property.promotionStartDate = undefined;
          property.promotionEndDate = undefined;
          await property.save();
        }

        deactivatedCount++;
        cronLogger.info(
          `[CleanupWorker] Deactivated expired promotion ${promotion._id} for property ${promotion.propertyId}`
        );
      } catch (error) {
        cronLogger.error(
          `[CleanupWorker] Error deactivating promotion ${promotion._id}:`,
          error
        );
      }
    }

    cronLogger.info(
      `[CleanupWorker] Successfully deactivated ${deactivatedCount}/${expiredPromotions.length} promotions`
    );

    // Also expire properties that were admin-promoted (no Promotion document)
    // and whose promotionEndDate has passed
    const expiredAdminPromotions = await Property.find({
      isPromoted: true,
      promotionEndDate: { $lt: now },
    });

    let adminDeactivatedCount = 0;
    for (const property of expiredAdminPromotions) {
      try {
        property.isPromoted = false;
        property.promotionTier = undefined;
        property.hasUrgentBadge = false;
        property.promotionStartDate = undefined;
        property.promotionEndDate = undefined;
        await property.save();
        adminDeactivatedCount++;
        cronLogger.info(
          `[CleanupWorker] Expired admin promotion for property ${property._id}`
        );
      } catch (error) {
        cronLogger.error(
          `[CleanupWorker] Error expiring admin promotion for property ${property._id}:`,
          error
        );
      }
    }

    if (adminDeactivatedCount > 0) {
      cronLogger.info(
        `[CleanupWorker] Expired ${adminDeactivatedCount} admin-promoted properties`
      );
    }
  } catch (error) {
    cronLogger.error('[CleanupWorker] Error in cleanup worker:', error);
  }
};
