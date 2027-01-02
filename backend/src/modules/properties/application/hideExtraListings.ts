import type { HydratedDocument, Types } from 'mongoose';
import Property from '../../../models/Property';
import User, { type IUser } from '../../../models/User';
import { invalidateCache } from '../../../middleware/cache';
import { createNotificationWithPush } from '../../../services/engagementService';
import { propertyLogger } from '../../../utils/logger';
import { AppError } from '../../../shared/http';
import { holderOf } from '../../billing/application/holderOf';
import { ownListingRule, type OnlineRule } from '../../billing/domain/listingPlan';
import { ONLINE_STATUSES, onlineFilter } from '../../billing/infrastructure/onlinePlaces';
import { extraListings, hideDate } from '../domain/extraListings';

type Seller = Pick<HydratedDocument<IUser>, '_id' | 'planEndedAt' | 'keepListings'>;

const onlineOf = (userId: unknown, rule: OnlineRule) =>
  Property.find({ ...onlineFilter(userId, rule.counts) }).select('_id createdAt title').sort({ createdAt: -1 }).lean();

const bringBack = async (userId: unknown, extra: Record<string, unknown> = {}): Promise<number> => {
  const { modifiedCount } = await Property.updateMany(
    { sellerId: userId, planHiddenAt: { $exists: true }, status: 'draft', ...extra },
    [{ $set: { status: { $ifNull: ['$planHiddenStatus', 'active'] } } }, { $unset: ['planHiddenAt', 'planHiddenStatus'] }],
  );
  return modifiedCount;
};

const hide = async (ids: readonly unknown[], now: Date): Promise<number> => {
  const { modifiedCount } = await Property.updateMany(
    { _id: { $in: ids }, status: { $in: ONLINE_STATUSES } }, [{ $set: { planHiddenStatus: '$status', planHiddenAt: now, status: 'draft' } }],
  );
  return modifiedCount;
};

const tellHidden = (userId: unknown, count: number, staying: number): Promise<unknown> => createNotificationWithPush({
  userId: String(userId), type: 'listings_hidden', title: count === 1 ? 'One listing is now hidden' : `${count} listings are now hidden`, icon: 'eye-off', priority: 'high',
  message: `Your plan ended more than 30 days ago, so ${staying === 1 ? 'one listing stays' : `${staying} listings stay`} online. The others are not deleted: they come back as soon as you have a plan again.`,
  data: { actionUrl: '/account/listings', actionLabel: 'See my listings', count },
}).catch((error: unknown) => propertyLogger.error('Telling about hidden listings failed:', error instanceof Error ? error.message : error));

/**
 * With a plan every hidden listing is online again. Without one, some weeks
 * after it ended, only the free number stays online. Safe to call at any time.
 */
export const settleHiddenListings = async (user: Seller, now = new Date()): Promise<{ hidden: number; back: number }> => {
  const rule = ownListingRule(await holderOf(user, now), now);
  if (rule.type === 'amount') return { hidden: 0, back: await changed(bringBack(user._id)) };
  // In an agency again: what they posted for it does not count as theirs
  const back = rule.counts === 'private' ? await changed(bringBack(user._id, { createdAsRole: { $ne: 'private_seller' } })) : 0;
  if (!user.planEndedAt || hideDate(user.planEndedAt) > now) return { hidden: 0, back };
  const extras = extraListings(await onlineOf(user._id, rule), user.keepListings ?? [], rule.limit);
  if (extras.length === 0) return { hidden: 0, back };
  const hidden = await changed(hide(extras.map(({ _id }) => _id), now));
  if (hidden > 0) await tellHidden(user._id, hidden, rule.limit);
  return { hidden, back };
};

const changed = async (work: Promise<number>): Promise<number> => {
  const count = await work;
  if (count > 0) invalidateCache('/api/properties');
  return count;
};

export interface HidingNotice { hideOn: Date; limit: number; online: number; toHide: number; keep: string[]; counts: 'private' | 'all' }

/** For the account page: how many listings will be hidden, and when. Null when nothing will. */
export const hidingNotice = async (user: Seller, now = new Date()): Promise<HidingNotice | null> => {
  const rule = ownListingRule(await holderOf(user, now), now);
  if (rule.type === 'amount' || !user.planEndedAt) return null;
  const online = await onlineOf(user._id, rule);
  const toHide = online.length - rule.limit;
  if (toHide <= 0) return null;
  const ids = new Set(online.map(({ _id }) => String(_id)));
  return {
    hideOn: hideDate(user.planEndedAt), limit: rule.limit, online: online.length, toHide, counts: rule.counts,
    keep: (user.keepListings ?? []).map(String).filter((id) => ids.has(id)),
  };
};

/** The person picks which listings stay online. */
export const chooseListingsToKeep = async (userId: unknown, listingIds: readonly string[]): Promise<HidingNotice | null> => {
  const user = await User.findById(userId);
  if (!user) throw AppError.notFound('User not found');
  const rule = ownListingRule(await holderOf(user));
  if (rule.type === 'amount') throw AppError.conflict('NOTHING_TO_CHOOSE', 'You have a plan, so all your listings stay online.');
  const ids = [...new Set(listingIds)];
  if (ids.length > rule.limit) throw AppError.badRequest('TOO_MANY', `Choose ${rule.limit} listings at most.`, 'listingIds');
  const own = new Set((await onlineOf(userId, rule)).map(({ _id }) => String(_id)));
  if (ids.some((id) => !own.has(id))) throw AppError.badRequest('NOT_YOURS', 'Choose from your listings that are online.', 'listingIds');
  user.keepListings = ids as unknown as Types.ObjectId[];
  await user.save();
  return hidingNotice(user);
};
