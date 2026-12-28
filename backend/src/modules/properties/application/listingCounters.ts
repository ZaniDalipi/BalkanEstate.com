import Property from '../../../models/Property';
import User from '../../../models/User';

export interface ListingCounts { activeListingsCount: number; privateSellerCount: number; agentCount: number }

/** How many listings somebody has now, sold and rented ones left out. */
export const countListingsOf = async (userId: unknown): Promise<ListingCounts> => {
  const listings = await Property.find({ sellerId: userId, status: { $in: ['active', 'pending', 'draft'] } }).select('createdAsRole').lean();
  const as = (role: string) => listings.filter(({ createdAsRole }) => createdAsRole === role).length;
  return { activeListingsCount: listings.length, privateSellerCount: as('private_seller'), agentCount: as('agent') };
};

export interface ShownCounts extends ListingCounts { listingsLimit?: number; tier?: string }

/**
 * Writes the numbers shown on an account. They are counted anew instead of
 * moved up and down, so a failure in between never leaves them wrong. What
 * somebody may still post is not decided here but in the billing module.
 */
export const recountListings = async (userId: unknown): Promise<ShownCounts> => {
  const counts = await countListingsOf(userId);
  const set = Object.fromEntries(Object.entries(counts).map(([field, count]) => [`subscription.${field}`, count]));
  const user = await User.findOneAndUpdate({ _id: userId, subscription: { $type: 'object' } }, { $set: set }, { new: true }).select('subscription').lean();
  return { ...counts, listingsLimit: user?.subscription?.listingsLimit, tier: user?.subscription?.tier };
};
