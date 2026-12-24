import { Types } from 'mongoose';
import { User } from '../../users/models';

export const EXTERNAL_SELLER_EMAIL = process.env.EXTERNAL_SELLER_EMAIL || 'external@balkanestateai.com';

let cachedExternalSellerId: Types.ObjectId | null = null;

/**
 * Lookup (and cache) the system "external" user id used as `sellerId` for imported listings.
 * Run `seedExternalSeller.ts` once to create this account.
 */
export const getExternalSellerId = async (): Promise<Types.ObjectId> => {
  if (cachedExternalSellerId) return cachedExternalSellerId;
  const user = await User.findOne({ email: EXTERNAL_SELLER_EMAIL }).select('_id').lean();
  if (!user) {
    throw new Error(
      `External seller account not found (email=${EXTERNAL_SELLER_EMAIL}). ` +
        `Run "ts-node src/scripts/seedExternalSeller.ts" before ingesting external listings.`
    );
  }
  cachedExternalSellerId = user._id as Types.ObjectId;
  return cachedExternalSellerId;
};
