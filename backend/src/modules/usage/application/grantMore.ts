import Agency from '../../../models/Agency';
import type { IUser } from '../../../models/User';
import { AppError } from '../../../shared/http';
import { getNextMonthStart } from '../../../utils/monthlyQuota';
import { addListings, listingAllowanceOf } from '../../billing';
import { giveExtraCoupons, type CouponTier } from '../../promotions';
import type { LimitName } from '../domain/limits';
import { addExtraUses, LISTINGS_ONLINE } from '../infrastructure/extraUses';
import { couponsOfPerson } from './couponUsage';
import { MONTHLY } from './usageOf';

export interface Given { amount: number; tier?: CouponTier }
/** Until when they count, and the codes when these are coupons. */
export interface Added { until: Date | null; codes?: string[] }

const addToListings = async (user: IUser, amount: number): Promise<Added> => {
  const { own } = await listingAllowanceOf(user);
  if (own.per !== 'online') return { until: (await addListings({ user }, amount)).until };
  await addExtraUses(user._id, LISTINGS_ONLINE, amount, null);
  return { until: null };
};

const addToAgency = async (agencyId: unknown, amount: number): Promise<Added> => {
  const agency = await Agency.findById(agencyId);
  if (!agency) throw AppError.notFound('Agency not found');
  return { until: (await addListings({ agency }, amount)).until };
};

/** Adds to one limit: for the month or year that runs now, or to stay where nothing starts again. */
export const grantMore = async (user: IUser, name: LimitName, { amount, tier = 'highlight' }: Given, agencyId?: unknown): Promise<Added> => {
  if (name === 'listings') return addToListings(user, amount);
  if (name === 'agency_listings') return addToAgency(agencyId, amount);
  if (name === 'promotion_coupons') {
    // Reading them first gives out the month's own, so these come on top
    const { accountId } = await couponsOfPerson(user);
    const { codes, until } = await giveExtraCoupons(accountId, tier, amount);
    return { codes, until };
  }
  const monthly = MONTHLY.find((one) => one.name === name);
  const until = monthly ? getNextMonthStart() : null;
  await addExtraUses(user._id, monthly?.feature ?? 'SAVED_SEARCHES', amount, until);
  return { until };
};
