import { Request, Response } from 'express';
import Property from '../infrastructure/models/Property';
import { IUser } from '../../users/models';
import { propertyLogger } from '../../../infrastructure/logging/logger';
import { invalidateCache } from '../../../infrastructure/cache/responseCache';
import { getObjectIdParam } from '../../../shared/utils/validateParams';

// @desc    Add a rental history entry manually
// @route   POST /api/properties/:id/rental-history
// @access  Private (owner only)
export const addRentalHistoryEntry = async (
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

    const property = await Property.findById(id);
    if (!property) {
      res.status(404).json({ message: 'Property not found' });
      return;
    }

    const currentUser = req.user as IUser;
    if (property.sellerId.toString() !== String(currentUser._id).toString()) {
      res.status(403).json({ message: 'Not authorized to update this property' });
      return;
    }

    const { startDate, endDate, monthlyRent, tenantName, notes } = req.body;
    if (!startDate || !endDate || monthlyRent === undefined) {
      res.status(400).json({ message: 'startDate, endDate, and monthlyRent are required' });
      return;
    }

    const entry = {
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      monthlyRent: Number(monthlyRent),
      tenantName: tenantName || undefined,
      notes: notes || undefined,
    };

    await Property.updateOne(
      { _id: property._id },
      { $push: { rentalHistory: entry } }
    );

    const updatedProperty = await Property.findById(property._id);
    invalidateCache('/api/properties');

    res.json({ property: updatedProperty });
  } catch (error: any) {
    propertyLogger.error('Add rental history error:', error);
    res.status(500).json({ message: 'Error adding rental history entry' });
  }
};

// @desc    Delete a rental history entry
// @route   DELETE /api/properties/:id/rental-history/:entryId
// @access  Private (owner only)
export const deleteRentalHistoryEntry = async (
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

    const entryId = getObjectIdParam(req, res, 'entryId');
    if (!entryId) return;

    const property = await Property.findById(id);
    if (!property) {
      res.status(404).json({ message: 'Property not found' });
      return;
    }

    const currentUser = req.user as IUser;
    if (property.sellerId.toString() !== String(currentUser._id).toString()) {
      res.status(403).json({ message: 'Not authorized to update this property' });
      return;
    }

    await Property.updateOne(
      { _id: property._id },
      { $pull: { rentalHistory: { _id: entryId } } }
    );

    const updatedProperty = await Property.findById(property._id);
    invalidateCache('/api/properties');

    res.json({ property: updatedProperty });
  } catch (error: any) {
    propertyLogger.error('Delete rental history error:', error);
    res.status(500).json({ message: 'Error deleting rental history entry' });
  }
};
