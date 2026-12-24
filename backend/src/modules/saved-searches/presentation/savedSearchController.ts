import { Request, Response } from 'express';
import SavedSearch, { type ISavedSearch } from '../infrastructure/models/SavedSearch';
import { IUser } from '../../users/models';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { MAX_NAME, readNewSavedSearch } from '../domain/newSavedSearch';
import { publicSavedSearch } from '../domain/publicSavedSearch';
import { seenWith } from '../domain/seenListings';

/** A saved search as the client gets it. */
const shown = (search: ISavedSearch) => publicSavedSearch(search.toJSON() as unknown as ISavedSearch);

// @desc    Get user's saved searches
// @route   GET /api/saved-searches
// @access  Private
export const getSavedSearches = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const savedSearches = await SavedSearch.find({ userId: String((req.user as IUser)._id) }).sort({
      lastAccessed: -1,
    });

    res.json({ savedSearches: savedSearches.map(shown) });
  } catch (error: any) {
    apiLogger.error('Get saved searches error:', error);
    res.status(500).json({ message: 'Error fetching saved searches' });
  }
};

// @desc    Create saved search
// @route   POST /api/saved-searches
// @access  Private
export const createSavedSearch = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const asked = readNewSavedSearch(req.body);
    if (asked.ok === false) {
      res.status(400).json({ message: asked.error });
      return;
    }

    const savedSearch = await SavedSearch.create({ userId: String((req.user as IUser)._id), ...asked.value });

    res.status(201).json({ savedSearch: shown(savedSearch) });
  } catch (error: any) {
    apiLogger.error('Create saved search error:', error);
    res.status(500).json({ message: 'Error creating saved search' });
  }
};

// @desc    Update saved search access time and seen properties
// @route   PATCH /api/saved-searches/:id/access
// @access  Private
export const updateAccessTime = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const savedSearch = await SavedSearch.findById(id);

    if (!savedSearch) {
      res.status(404).json({ message: 'Saved search not found' });
      return;
    }

    // Check ownership
    if (savedSearch.userId.toString() !== String((req.user as IUser)._id).toString()) {
      res.status(403).json({ message: 'Not authorized to update this search' });
      return;
    }

    savedSearch.lastAccessed = new Date();

    // Update seen property IDs if provided
    if (req.body.seenPropertyIds && Array.isArray(req.body.seenPropertyIds)) {
      savedSearch.seenPropertyIds = seenWith(savedSearch.seenPropertyIds ?? [], req.body.seenPropertyIds);
    }

    await savedSearch.save();

    res.json({ savedSearch: shown(savedSearch) });
  } catch (error: any) {
    apiLogger.error('Update access time error:', error);
    res.status(500).json({ message: 'Error updating access time' });
  }
};

// @desc    Update saved search name
// @route   PUT /api/saved-searches/:id
// @access  Private
export const updateSavedSearch = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const savedSearch = await SavedSearch.findById(id);

    if (!savedSearch) {
      res.status(404).json({ message: 'Saved search not found' });
      return;
    }

    // Check ownership
    if (savedSearch.userId.toString() !== String((req.user as IUser)._id).toString()) {
      res.status(403).json({ message: 'Not authorized to update this search' });
      return;
    }

    const { name } = req.body;

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        res.status(400).json({ message: 'Name cannot be empty' });
        return;
      }
      savedSearch.name = name.trim().slice(0, MAX_NAME);
    }

    await savedSearch.save();

    res.json({
      message: 'Saved search updated successfully',
      savedSearch: shown(savedSearch),
    });
  } catch (error: any) {
    apiLogger.error('Update saved search error:', error);
    res.status(500).json({ message: 'Error updating saved search' });
  }
};

// @desc    Update saved search alert settings
// @route   PATCH /api/saved-searches/:id/alerts
// @access  Private
export const updateAlertSettings = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const { alertsEnabled, alertFrequency } = req.body;

    // Validate frequency
    const validFrequencies = ['instant', 'daily', 'weekly'];
    if (alertFrequency && !validFrequencies.includes(alertFrequency)) {
      res.status(400).json({ message: 'Invalid alert frequency. Must be instant, daily, or weekly' });
      return;
    }

    // Build update — only touch the fields being changed
    const updateFields: Record<string, unknown> = {};
    if (typeof alertsEnabled === 'boolean') {
      updateFields.alertsEnabled = alertsEnabled;
    }
    if (alertFrequency && validFrequencies.includes(alertFrequency)) {
      updateFields.alertFrequency = alertFrequency;
    }

    // Use findOneAndUpdate to avoid full-document validation on save(),
    // which can fail for older documents with legacy field values
    const savedSearch = await SavedSearch.findOneAndUpdate(
      { _id: id, userId: (req.user as IUser)._id },
      { $set: updateFields },
      { new: true }
    );

    if (!savedSearch) {
      // Could be not found or not owned by this user
      const exists = await SavedSearch.exists({ _id: id });
      if (!exists) {
        res.status(404).json({ message: 'Saved search not found' });
      } else {
        res.status(403).json({ message: 'Not authorized to update this search' });
      }
      return;
    }

    apiLogger.info(`[savedSearchController] Updated alerts for search ${savedSearch._id}: enabled=${savedSearch.alertsEnabled}, frequency=${savedSearch.alertFrequency}`);

    res.json({
      message: 'Alert settings updated successfully',
      savedSearch: shown(savedSearch),
    });
  } catch (error: any) {
    apiLogger.error('Update alert settings error:', error);
    res.status(500).json({ message: 'Error updating alert settings' });
  }
};

// @desc    Delete all saved searches for user
// @route   DELETE /api/saved-searches/all
// @access  Private
export const deleteAllSavedSearches = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const result = await SavedSearch.deleteMany({ userId: String((req.user as IUser)._id) });

    res.json({ message: `Deleted ${result.deletedCount} saved searches` });
  } catch (error: any) {
    apiLogger.error('Delete all saved searches error:', error);
    res.status(500).json({ message: 'Error deleting saved searches' });
  }
};

// @desc    Delete saved search
// @route   DELETE /api/saved-searches/:id
// @access  Private
export const deleteSavedSearch = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const savedSearch = await SavedSearch.findById(id);

    if (!savedSearch) {
      res.status(404).json({ message: 'Saved search not found' });
      return;
    }

    // Check ownership
    if (savedSearch.userId.toString() !== String((req.user as IUser)._id).toString()) {
      res.status(403).json({ message: 'Not authorized to delete this search' });
      return;
    }

    await savedSearch.deleteOne();

    res.json({ message: 'Saved search deleted successfully' });
  } catch (error: any) {
    apiLogger.error('Delete saved search error:', error);
    res.status(500).json({ message: 'Error deleting saved search' });
  }
};
