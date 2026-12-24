import Property from './models/Property';

/** A seller's listings that take a place in their plan, in all and by role. */
export const countListingsOf = async (sellerId: unknown): Promise<{ active: number; privateSeller: number; agent: number }> => {
  const listings = await Property.find({ sellerId, status: { $in: ['active', 'pending', 'draft'] } }).select('createdAsRole').lean();
  return {
    active: listings.length,
    privateSeller: listings.filter(l => l.createdAsRole === 'private_seller').length,
    agent: listings.filter(l => l.createdAsRole === 'agent').length,
  };
};
