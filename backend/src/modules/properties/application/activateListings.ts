import Property from '../../../models/Property';
import { reserveStatus, type ListingRefusal } from '../../billing';
import { recountListings } from './listingCounters';

export interface Activated { affected: number; refused: number; /** Why the first one was refused. */ refusal: ListingRefusal | null }

/** Puts several listings online, each one only if there is a place for it. */
export const activateListings = async (filter: Record<string, unknown>): Promise<Activated> => {
  const listings = await Property.find({ $and: [filter, { status: { $ne: 'active' } }] }).select('sellerId createdAsRole status').sort({ createdAt: -1 }).lean();
  const result: Activated = { affected: 0, refused: 0, refusal: null };
  for (const listing of listings) {
    const place = await reserveStatus(listing, 'active');
    if (place.ok === false) {
      result.refused += 1;
      result.refusal ??= place.refusal;
      continue;
    }
    const { modifiedCount } = await Property.updateOne({ _id: listing._id, status: listing.status }, { $set: { status: 'active' }, $unset: { planHiddenAt: 1, planHiddenStatus: 1 } });
    await (modifiedCount === 1 ? place.keep() : place.release());
    result.affected += modifiedCount;
  }
  for (const sellerId of new Set(listings.map((listing) => String(listing.sellerId)))) await recountListings(sellerId);
  return result;
};
