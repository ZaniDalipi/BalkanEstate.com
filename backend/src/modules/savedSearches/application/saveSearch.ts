import SavedSearch, { type ISavedSearch } from '../../../models/SavedSearch';
import type { IUser } from '../../../models/User';
import { AppError } from '../../../shared/http';
import { FREE_TIER_LIMITS } from '../../../config/subscriptionConstants';
import { resolvePlanLimit, UNLIMITED_USES } from '../../../utils/planLimits';
import type { NewSavedSearch } from '../domain/newSavedSearch';

const refusal = (limit: number): AppError => {
  const message = limit <= FREE_TIER_LIMITS.SAVED_SEARCHES
    ? `You can save ${limit} searches. Delete one, or get Pro to save more.`
    : `You can save ${limit} searches. Delete one to save another.`;
  return new AppError(403, 'SAVED_SEARCH_LIMIT_REACHED', message, undefined, { limit, help: limit <= FREE_TIER_LIMITS.SAVED_SEARCHES ? 'buy_pro' : 'delete_one' });
};

/** How many searches this account may have, or -1. Somebody who has more already keeps them. */
export const savedSearchLimit = (user: IUser): Promise<number> => resolvePlanLimit(user, 'SAVED_SEARCHES');

export const saveSearch = async (user: IUser, search: NewSavedSearch): Promise<ISavedSearch> => {
  const userId = String(user._id);
  const limit = await savedSearchLimit(user);
  if (limit === UNLIMITED_USES) return SavedSearch.create({ userId, ...search });
  if ((await SavedSearch.countDocuments({ userId })) >= limit) throw refusal(limit);
  const saved = await SavedSearch.create({ userId, ...search });
  // Counted again with this one in it: of requests at the same moment none gets past the limit
  if ((await SavedSearch.countDocuments({ userId, _id: { $lte: saved._id } })) > limit) {
    await SavedSearch.deleteOne({ _id: saved._id });
    throw refusal(limit);
  }
  return saved;
};
