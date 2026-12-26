import type { Types } from 'mongoose';
import User from '../models/User';

/** The listing counts an account page shows, sent back after they change. */
export interface SubscriptionCounters {
  activeListingsCount?: number;
  privateSellerCount?: number;
  agentCount?: number;
  listingsLimit?: number;
  listingsCreatedThisMonth?: number;
  monthResetDate?: Date;
  tier?: string;
}

export const readSubscriptionCounters = async (
  userId: Types.ObjectId | string
): Promise<SubscriptionCounters | null> => {
  const user = await User.findById(userId).select('subscription').lean();
  const s = user?.subscription;
  if (!s) return null;
  return {
    activeListingsCount: s.activeListingsCount,
    privateSellerCount: s.privateSellerCount,
    agentCount: s.agentCount,
    listingsLimit: s.listingsLimit,
    listingsCreatedThisMonth: s.listingsCreatedThisMonth,
    monthResetDate: s.monthResetDate,
    tier: s.tier,
  };
};
