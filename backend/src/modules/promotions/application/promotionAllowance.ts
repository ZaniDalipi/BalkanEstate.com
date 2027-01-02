import { Agency } from '../../agencies/models';
import Promotion, { type IPromotion } from '../infrastructure/models/Promotion';
import { AppError } from '../../../shared/http/coded';
import { getAgencyAllocation, type PromotionTierType } from './promotionService';

/** What an agency's plan allows each month, the discount its agents get, and a promotion of one's own. */
const ALLOWANCE_FIELD: Partial<Record<PromotionTierType, 'monthlyFeaturedAds' | 'monthlyHighlightAds' | 'monthlyPremiumAds'>> = { featured: 'monthlyFeaturedAds', highlight: 'monthlyHighlightAds', premium: 'monthlyPremiumAds' };

export const allowanceOf = async (userId: string, tier: PromotionTierType) => {
  const agency = await Agency.findOne({ ownerId: userId });
  if (!agency) throw AppError.forbidden('NO_AGENCY', 'Agency allocation requested but no agency found');
  const plan = getAgencyAllocation(agency.isSubscriptionActive() ? agency.subscriptionPlan || 'free' : 'free');
  if (!plan) throw AppError.forbidden('INVALID_PLAN', 'Invalid agency subscription plan');
  const field = ALLOWANCE_FIELD[tier];
  const perMonth = field ? plan[field] : 0;
  const usage = await (Promotion as unknown as { getAgencyMonthlyUsage(id: unknown): Promise<Record<PromotionTierType, number>> }).getAgencyMonthlyUsage(agency._id);
  if (usage[tier] >= perMonth) throw AppError.forbidden('ALLOCATION_EXCEEDED', `Your agency has used all ${tier} promotions for this month`);
  return { agencyId: agency._id as never, perMonth };
};

export const agencyDiscount = async (userId: string): Promise<number> => {
  const agency = await Agency.findOne({ agents: userId });
  return (agency && getAgencyAllocation(agency.subscriptionPlan || 'free')?.discountPercentage) || 0;
};

export const ownPromotion = async (id: string, userId: string): Promise<IPromotion> => {
  const promotion = (await Promotion.findById(id)) ?? (await Promotion.findOne({ propertyId: id, isActive: true, endDate: { $gt: new Date() } }));
  if (!promotion) throw AppError.notFound('Promotion not found');
  if (String(promotion.userId) !== userId) throw AppError.forbidden('FORBIDDEN', 'Not authorized to extend this promotion');
  return promotion;
};
