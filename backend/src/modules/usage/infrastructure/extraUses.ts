import mongoose from 'mongoose';
import ExtraUses from './models/ExtraUses';

/** Places for listings that are online at the same time, for accounts without a monthly or yearly number. */
export const LISTINGS_ONLINE = 'LISTINGS_ONLINE';

/** How many uses the team added for this account that count now. */
export const extraUsesOf = async (userId: unknown, feature: string, now = new Date()): Promise<number> => {
  if (!mongoose.isValidObjectId(userId)) return 0;
  const added = await ExtraUses.find({ userId, feature, $or: [{ until: null }, { until: { $gt: now } }] }).select('amount').lean();
  return added.reduce((sum, { amount }) => sum + amount, 0);
};

export const addExtraUses = async (userId: unknown, feature: string, amount: number, until: Date | null): Promise<void> => {
  await ExtraUses.updateOne({ userId, feature, until }, { $inc: { amount } }, { upsert: true });
};
