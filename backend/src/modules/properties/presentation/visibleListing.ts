import type { NextFunction, Request, Response } from 'express';
import Property from '../infrastructure/models/Property';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { mayView, VISIBILITY_FIELDS, type Viewer } from '../domain/visibility';

/**
 * Before anything about one listing (its price history, its area): "not found"
 * to whoever may not see the listing. Run `optionalAuth` first.
 */
export const visibleListing = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const id = getObjectIdParam(req, res, 'id');
  if (!id) return;
  const listing = await Property.findById(id).select(VISIBILITY_FIELDS).lean();
  if (!listing || !mayView(listing, req.user as Viewer | undefined)) {
    res.status(404).json({ message: 'Property not found' });
    return;
  }
  next();
};
