import Property from '../../../models/Property';
import type { OnlineRule } from '../domain/listingPlan';
import OnlinePlaces from './models/OnlinePlaces';

/** A listing that did not appear online by then was not saved. */
const PENDING_MS = 2 * 60_000;
const TRIES = 20;

/** What counts as online. A draft, a hidden, a sold or a rented listing takes no place. */
export const ONLINE_STATUSES: readonly string[] = ['active', 'pending'];

export const onlineFilter = (userId: unknown, counts: OnlineRule['counts']) => ({
  sellerId: userId, status: { $in: ONLINE_STATUSES }, ...(counts === 'private' ? { createdAsRole: 'private_seller' } : {}),
});

export const countOnline = (userId: unknown, counts: OnlineRule['counts'], except: readonly unknown[] = []): Promise<number> =>
  Property.countDocuments({ ...onlineFilter(userId, counts), _id: { $nin: except } });

/** Takes a place among the listings online, or answers how many there are when it is full. */
export const takeOnlinePlace = async (userId: unknown, listingId: unknown, rule: OnlineRule): Promise<{ ok: true } | { ok: false; online: number }> => {
  await OnlinePlaces.updateOne({ userId }, { $setOnInsert: { ticket: 0, pending: [] } }, { upsert: true }).catch(() => undefined);
  for (let attempt = 0; attempt < TRIES; attempt += 1) {
    const places = await OnlinePlaces.findOne({ userId }).lean();
    const now = new Date();
    const pending = (places?.pending ?? []).filter(({ at, listingId: id }) => now.getTime() - at.getTime() < PENDING_MS && String(id) !== String(listingId));
    const online = pending.length + await countOnline(userId, rule.counts, [listingId, ...pending.map((one) => one.listingId)]);
    if (online >= rule.limit) return { ok: false, online };
    const taken = await OnlinePlaces.updateOne(
      { userId, ticket: places?.ticket ?? 0 }, { $inc: { ticket: 1 }, $set: { pending: [...pending, { listingId, at: now }] } },
    );
    if (taken.modifiedCount === 1) return { ok: true };
  }
  return { ok: false, online: rule.limit };
};

/** The listing is saved, or was given up: from now on only what is really online counts. */
export const settleOnlinePlace = async (userId: unknown, listingId: unknown): Promise<void> => {
  await OnlinePlaces.updateOne({ userId }, { $pull: { pending: { listingId } } });
};
