import { User } from '../../users/models';
import type { IUser } from '../../users/models';
import { logger } from '../../../infrastructure/logging/logger';
import { FREE_TIER_LIMITS } from '../domain/subscriptionConstants';
import listingLimitService from './listingLimitService';

/** Why a listing cannot be created, as the API answers it. */
export interface ListingRefusal { status: 403 | 500; body: Record<string, unknown> & { message: string; code: string } }

export type ListingReservation =
  | {
      ok: true;
      /** The user after the place was counted. */
      user: IUser;
      /** Gives the place back when the listing could not be saved. */
      release: () => Promise<void>;
    }
  | { ok: false; refusal: ListingRefusal };

const refuse = (status: 403 | 500, body: ListingRefusal['body']): ListingReservation => ({ ok: false, refusal: { status, body } });

/** Plans that allow a number of new listings each month; the others allow a number at a time. */
const hasMonthlyPlan = (user: IUser): boolean =>
  !!user.subscriptionPlan && ['pro', 'agency_agent', 'agency_owner'].includes(user.subscription.tier);

/** This month's allowance and use, with the count set back to zero in a new month. */
const monthlyUseOf = async (user: IUser): Promise<{ allowance: number; created: number }> => {
  // Prefer stored subscription limit (may be admin-overridden) over product default
  const allowance = user.subscription.listingsLimit || await listingLimitService.getMonthlyAllowance(user.subscriptionPlan!);

  // First time using the monthly model
  if (!user.subscription.monthResetDate) {
    user.subscription.monthResetDate = new Date();
    await user.save();
  }
  if (listingLimitService.isMonthBoundaryPassed(user.subscription.monthResetDate)) {
    user.subscription.listingsCreatedThisMonth = 0;
    user.subscription.monthResetDate = new Date();
    await user.save();
  }
  return { allowance, created: user.subscription.listingsCreatedThisMonth || 0 };
};

/**
 * Takes one place of the seller's plan for a new listing, or says why there is
 * none. The check and the count are one database update, so two listings sent
 * together cannot both take the last place.
 */
export const reserveListing = async (user: IUser, role: 'agent' | 'private_seller'): Promise<ListingReservation> => {
  const tier = user.subscription.tier || 'free';
  const monthly = hasMonthlyPlan(user);
  let allowance = 0;

  if (monthly) {
    try {
      const use = await monthlyUseOf(user);
      allowance = use.allowance;
      if (use.created >= allowance) {
        return refuse(403, {
          message: `You have reached your monthly listing limit (${use.created}/${allowance}). Resets at the start of next month.`,
          code: 'MONTHLY_LISTING_LIMIT_REACHED',
          tier,
          created: use.created,
          monthlyAllowance: allowance,
        });
      }
    } catch (error) {
      logger.error('Error checking monthly listing limit', { userId: user._id, error: error instanceof Error ? error.message : String(error) });
      return refuse(500, { message: 'Error checking listing limits. Please try again.', code: 'LISTING_LIMIT_CHECK_ERROR' });
    }
  }

  const freeLimit = FREE_TIER_LIMITS.LISTINGS;
  const roleCount = role === 'agent' ? 'subscription.agentCount' : 'subscription.privateSellerCount';
  const counted = { 'subscription.activeListingsCount': 1, [roleCount]: 1, listingsCount: 1, totalListingsCreated: 1 };
  const byMonth = monthly && allowance > 0;

  const updated = await User.findOneAndUpdate(
    byMonth
      ? { _id: user._id, 'subscription.listingsCreatedThisMonth': { $lt: allowance } }
      : { _id: user._id, 'subscription.activeListingsCount': { $lt: freeLimit } },
    { $inc: byMonth ? { ...counted, 'subscription.listingsCreatedThisMonth': 1 } : counted },
    { new: true },
  );
  if (updated) {
    const giveBack = Object.fromEntries(Object.keys(counted).map(field => [field, -1]));
    return { ok: true, user: updated, release: async () => { await User.findByIdAndUpdate(user._id, { $inc: giveBack }); } };
  }

  const now = (await User.findById(user._id))?.subscription;
  if (monthly) {
    const created = now?.listingsCreatedThisMonth || 0;
    return refuse(403, {
      message: `Monthly listing limit reached (${created}/${allowance}). Resets at the start of next month.`,
      code: 'MONTHLY_LISTING_LIMIT_REACHED',
      tier,
      created,
      monthlyAllowance: allowance,
    });
  }
  return refuse(403, {
    message: `You have reached your free tier limit of ${freeLimit} active listings. Upgrade to Pro for more listings!`,
    code: 'FREE_LISTING_LIMIT_REACHED',
    tier,
    limit: freeLimit,
    current: now?.activeListingsCount || 0,
    upgradeAvailable: true,
  });
};
