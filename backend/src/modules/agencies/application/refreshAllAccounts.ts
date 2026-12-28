import User from '../../../models/User';
import { recountListings } from '../../properties';
import { agencyLogger } from '../../../utils/logger';
import { refreshAccount } from './refreshAccount';

/** Every account in line with its plan records, its agency and its listings, one after the other. */
export const refreshAllAccounts = async (): Promise<{ total: number; synced: number; failed: number }> => {
  const ids = await User.find({}).select('_id').lean();
  let synced = 0;
  for (const { _id } of ids) {
    try {
      const user = await User.findById(_id);
      if (!user) continue;
      await refreshAccount(user);
      await user.save({ validateModifiedOnly: true });
      await recountListings(_id);
      synced += 1;
    } catch (error) {
      agencyLogger.error(`Refreshing account ${String(_id)} failed:`, error instanceof Error ? error.message : error);
    }
  }
  return { total: ids.length, synced, failed: ids.length - synced };
};
