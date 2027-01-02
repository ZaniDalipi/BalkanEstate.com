import Agency, { type IAgency } from '../infrastructure/models/Agency';
import { Property } from '../../properties/models';
import { AppError } from '../../../shared/http/coded';

/** Uses one of the agency's monthly promotion coupons on a listing of its team. */
export const usePoolCoupon = async (agency: IAgency, propertyId: string): Promise<IAgency['promotionCoupons']> => {
  const team = [agency.ownerId, ...agency.agents];
  if (!(await Property.exists({ _id: propertyId, sellerId: { $in: team } }))) throw AppError.notFound('Property not found');

  const lastRefresh = agency.promotionCoupons.lastRefresh;
  agency.refreshPromotionCoupons();
  if (agency.promotionCoupons.lastRefresh !== lastRefresh) {
    const { available, used, lastRefresh: refreshedAt } = agency.promotionCoupons;
    // Only the first request of the month refills the pool.
    await Agency.updateOne({ _id: agency._id, 'promotionCoupons.lastRefresh': lastRefresh }, {
      $set: { 'promotionCoupons.available': available, 'promotionCoupons.used': used, 'promotionCoupons.lastRefresh': refreshedAt },
    });
  }
  const after = await Agency.findOneAndUpdate(
    { _id: agency._id, 'promotionCoupons.available': { $gt: 0 } },
    { $inc: { 'promotionCoupons.available': -1, 'promotionCoupons.used': 1 } },
    { new: true },
  );
  if (!after) {
    const { monthly } = agency.promotionCoupons;
    throw new AppError(400, 'NO_COUPONS_AVAILABLE', 'No promotion coupons available. Pool refreshes monthly.', undefined, { available: 0, monthly });
  }
  return after.promotionCoupons;
};
