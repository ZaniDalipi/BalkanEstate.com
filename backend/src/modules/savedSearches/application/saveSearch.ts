import SavedSearch, { type ISavedSearch } from '../../../models/SavedSearch';
import type { IUser } from '../../../models/User';
import { AppError } from '../../../shared/http';
import { hasMoreThanFree, resolvePlanLimit, UNLIMITED_USES } from '../../../utils/planLimits';
import type { NewSavedSearch } from '../domain/newSavedSearch';

const refusal = async (user: IUser, limit: number): Promise<AppError> => {
  const proHelps = !(await hasMoreThanFree(user, 'SAVED_SEARCHES'));
  const message = proHelps
    ? `You can save ${limit} searches. Delete one, or get Pro to save more.`
    : `You can save ${limit} searches. Delete one to save another.`;
  return new AppError(403, 'SAVED_SEARCH_LIMIT_REACHED', message, undefined, { limit, help: proHelps ? 'buy_pro' : 'delete_one' });
};

/** How many searches this account may have, or -1. Somebody who has more already keeps them. */
export const savedSearchLimit = (user: IUser): Promise<number> => resolvePlanLimit(user, 'SAVED_SEARCHES');

export const saveSearch = async (user: IUser, search: NewSavedSearch): Promise<ISavedSearch> => {
  const userId = String(user._id);
  const limit = await savedSearchLimit(user);
  if (limit === UNLIMITED_USES) return SavedSearch.create({ userId, ...search });
  if ((await SavedSearch.countDocuments({ userId })) >= limit) throw await refusal(user, limit);
  const saved = await SavedSearch.create({ userId, ...search });
  // Counted again with this one in it: of requests at the same moment none gets past the limit
  if ((await SavedSearch.countDocuments({ userId, _id: { $lte: saved._id } })) > limit) {
    await SavedSearch.deleteOne({ _id: saved._id });
    throw await refusal(user, limit);
  }
  return saved;
};
