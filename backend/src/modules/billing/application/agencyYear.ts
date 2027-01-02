import Subscription from '../infrastructure/models/Subscription';
import { User } from '../../users/models';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { AppError } from '../../../shared/http/coded';
import { agencyYearEnd } from '../domain/agencyYear';

const AGENCY_PLANS = ['agency_yearly', 'seller_enterprise_yearly'];

export interface AgencyYear { expiresAt: Date; source: 'paid' | 'free' }

/**
 * Until when a new agency of this account runs: the plan the owner pays for,
 * or the free first year counted from its first day. No card is asked for and
 * nothing is charged when the year ends.
 */
export const agencyYearFor = async (userId: string, now = new Date()): Promise<AgencyYear> => {
  const paid = await Subscription.findOne({
    userId, productId: { $in: AGENCY_PLANS }, store: { $ne: 'agency_creation' }, status: { $in: ['active', 'trial', 'grace'] }, expirationDate: { $gt: now },
  }).sort({ expirationDate: -1 });
  if (paid) return { expiresAt: paid.expirationDate, source: 'paid' };

  const user = await User.findById(userId).select('agencyYearStartedAt');
  // Accounts from before the date was kept: the subscription of their first agency knows it.
  const earlier = user?.agencyYearStartedAt ? null : await Subscription.findOne({ userId, store: 'agency_creation' }).sort({ createdAt: 1 });
  const startedAt = user?.agencyYearStartedAt ?? earlier?.createdAt ?? now;
  if (!user?.agencyYearStartedAt) {
    await User.updateOne({ _id: userId, agencyYearStartedAt: { $exists: false } }, { $set: { agencyYearStartedAt: startedAt } });
  }
  const expiresAt = agencyYearEnd(startedAt);
  if (expiresAt <= now) {
    recordSecurityEvent({ type: 'promo.refused', userId, details: { reason: 'agency_year_used' } });
    throw new AppError(402, 'AGENCY_PLAN_REQUIRED', 'Your free agency year has ended. Please choose an agency plan first.');
  }
  return { expiresAt, source: 'free' };
};
