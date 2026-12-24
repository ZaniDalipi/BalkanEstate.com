import type { Request, Response } from 'express';
import SavedSearch from '../infrastructure/models/SavedSearch';
import type { IUser } from '../../users/models';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { encodeId } from '../../../shared/utils/idObfuscation';
import { pagingOf } from '../../../shared/utils/paging';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { listListings } from '../../properties';
import { inBatches } from '../application/inBatches';
import { countMatches, queryOf } from '../application/matchSavedSearch';

const PAGE = 24;
const MAX_PAGE = 100;

// @desc    How many listings each of the user's saved searches finds, and how many are new
// @route   GET /api/saved-searches/counts
// @access  Private
export async function getSavedSearchCounts(req: Request, res: Response): Promise<void> {
  try {
    const searches = await SavedSearch.find({ userId: (req.user as IUser)._id })
      .select('filters drawnBoundsJSON lastAccessed').lean();
    const counts = await inBatches(searches, async (search) => ({ id: encodeId(String(search._id)), ...(await countMatches(search)) }));
    res.json({ counts });
  } catch (error) {
    apiLogger.error('Count saved searches error:', error);
    res.status(500).json({ message: 'Error counting saved searches' });
  }
}

// @desc    The listings a saved search finds now
// @route   GET /api/saved-searches/:id/listings
// @access  Private
export async function getSavedSearchListings(req: Request, res: Response): Promise<void> {
  const id = getObjectIdParam(req, res, 'id');
  if (!id) return;
  try {
    const search = await SavedSearch.findOne({ _id: id, userId: (req.user as IUser)._id }).select('filters drawnBoundsJSON').lean();
    if (!search) {
      res.status(404).json({ message: 'Saved search not found' });
      return;
    }
    const { page, limit } = pagingOf(req.query, PAGE, MAX_PAGE);
    const query = queryOf(search);
    res.json(query
      ? await listListings({ ...query, page: String(page), limit: String(limit) })
      : { properties: [], pagination: { page, limit, total: 0, pages: 0, hasMore: false } });
  } catch (error) {
    apiLogger.error('Saved search listings error:', error);
    res.status(500).json({ message: 'Error fetching the listings of a saved search' });
  }
}
