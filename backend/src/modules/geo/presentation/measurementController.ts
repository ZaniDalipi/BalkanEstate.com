import { Request, Response } from 'express';
import { User } from '../../users/models';
import { generateSecureMeasurementId } from '../../../shared/utils/secureRandom';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { getParam } from '../../../shared/utils/validateParams';

interface MeasurementPoint {
  lat: number;
  lng: number;
}

interface SavedMeasurement {
  id: string;
  name: string;
  points: MeasurementPoint[];
  type: 'distance' | 'area';
  distance?: number;
  area?: number;
  perimeter?: number;
  address?: string;
  notes?: string;
  createdAt: Date;
  updatedAt?: Date;
}

// Maximum measurements per user
const MAX_MEASUREMENTS_FREE = 5;
const MAX_MEASUREMENTS_PRO = 50;

/**
 * @desc    Get user's saved measurements
 * @route   GET /api/measurements
 * @access  Private
 */
export const getMeasurements = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const user = await User.findById(userId).select('savedMeasurements proSubscription isSubscribed');

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const measurements = (user.savedMeasurements || []).map(m => {
      const obj = (m as any).toObject();
      return { ...obj, id: (m as any)._id.toString() };
    });
    const isPro = user.proSubscription?.isActive || user.isSubscribed;
    const maxAllowed = isPro ? MAX_MEASUREMENTS_PRO : MAX_MEASUREMENTS_FREE;

    res.status(200).json({
      success: true,
      measurements,
      count: measurements.length,
      maxAllowed,
      isPro,
    });
  } catch (error: any) {
    apiLogger.error('Error getting measurements:', error);
    res.status(500).json({ message: 'Error getting measurements' });
  }
};

/**
 * @desc    Save a new measurement
 * @route   POST /api/measurements
 * @access  Private
 */
export const saveMeasurement = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const { name, points, type, distance, area, perimeter, address, notes } = req.body;

    // Validation
    if (!name || !points || !type) {
      res.status(400).json({ message: 'Name, points, and type are required' });
      return;
    }

    if (!Array.isArray(points) || points.length < 2) {
      res.status(400).json({ message: 'At least 2 points are required' });
      return;
    }

    if (type === 'area' && points.length < 3) {
      res.status(400).json({ message: 'At least 3 points are required for area measurement' });
      return;
    }

    // Validate points
    for (const point of points) {
      if (typeof point.lat !== 'number' || typeof point.lng !== 'number') {
        res.status(400).json({ message: 'Invalid point coordinates' });
        return;
      }
      if (point.lat < -90 || point.lat > 90 || point.lng < -180 || point.lng > 180) {
        res.status(400).json({ message: 'Coordinates out of valid range' });
        return;
      }
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Check measurement limit
    const isPro = user.proSubscription?.isActive || user.isSubscribed;
    const maxAllowed = isPro ? MAX_MEASUREMENTS_PRO : MAX_MEASUREMENTS_FREE;
    const currentCount = user.savedMeasurements?.length || 0;

    if (currentCount >= maxAllowed) {
      res.status(403).json({
        message: `Maximum measurements limit reached (${maxAllowed}). ${!isPro ? 'Upgrade to Pro for more storage.' : ''}`,
        code: 'LIMIT_REACHED',
        limit: maxAllowed,
        isPro,
      });
      return;
    }

    // Create measurement with secure random ID
    const measurement: SavedMeasurement = {
      id: generateSecureMeasurementId(),
      name: name.trim().substring(0, 100), // Limit name length
      points,
      type,
      distance,
      area,
      perimeter,
      address: address?.trim().substring(0, 200),
      notes: notes?.trim().substring(0, 500),
      createdAt: new Date(),
    };

    // Initialize array if doesn't exist
    if (!user.savedMeasurements) {
      user.savedMeasurements = [];
    }

    user.savedMeasurements.push(measurement as any);
    await user.save();

    apiLogger.info(`📏 Measurement saved for user ${user._id}: ${measurement.name} (${measurement.type})`);

    res.status(201).json({
      success: true,
      message: 'Measurement saved successfully',
      measurement,
      count: user.savedMeasurements.length,
      maxAllowed,
    });
  } catch (error: any) {
    apiLogger.error('Error saving measurement:', error);
    res.status(500).json({ message: 'Error saving measurement' });
  }
};

/**
 * @desc    Update a measurement
 * @route   PUT /api/measurements/:id
 * @access  Private
 */
export const updateMeasurement = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;
    const id = getParam(req, 'id');

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const { name, address, notes } = req.body;

    // Build update fields conditionally
    const updateFields: Record<string, any> = {
      'savedMeasurements.$.updatedAt': new Date(),
    };
    if (name) {
      updateFields['savedMeasurements.$.name'] = name.trim().substring(0, 100);
    }
    if (address !== undefined) {
      updateFields['savedMeasurements.$.address'] = address?.trim().substring(0, 200);
    }
    if (notes !== undefined) {
      updateFields['savedMeasurements.$.notes'] = notes?.trim().substring(0, 500);
    }

    // Look up by _id (the value the frontend always receives from getMeasurements)
    const result = await User.updateOne(
      { _id: userId, 'savedMeasurements._id': id },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      res.status(404).json({ message: 'Measurement not found' });
      return;
    }

    // Fetch the updated measurement to return it
    const updatedUser = await User.findOne(
      { _id: userId },
      { savedMeasurements: { $elemMatch: { _id: id } } }
    );
    const measurement = updatedUser?.savedMeasurements?.[0];

    res.status(200).json({
      success: true,
      message: 'Measurement updated successfully',
      measurement,
    });
  } catch (error: any) {
    apiLogger.error('Error updating measurement:', error);
    res.status(500).json({ message: 'Error updating measurement' });
  }
};

/**
 * @desc    Delete a measurement
 * @route   DELETE /api/measurements/:id
 * @access  Private
 */
export const deleteMeasurement = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;
    const id = getParam(req, 'id');

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    // Look up by _id (the value the frontend always receives from getMeasurements)
    const result = await User.updateOne(
      { _id: userId, 'savedMeasurements._id': id },
      { $pull: { savedMeasurements: { _id: id } } }
    );

    if (result.matchedCount === 0) {
      res.status(404).json({ message: 'Measurement not found' });
      return;
    }

    const updatedUser = await User.findById(userId).select('savedMeasurements');

    res.status(200).json({
      success: true,
      message: 'Measurement deleted successfully',
      count: updatedUser?.savedMeasurements?.length || 0,
    });
  } catch (error: any) {
    apiLogger.error('Error deleting measurement:', error);
    res.status(500).json({ message: 'Error deleting measurement' });
  }
};

/**
 * @desc    Get a single measurement by ID
 * @route   GET /api/measurements/:id
 * @access  Private
 */
export const getMeasurementById = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;
    const id = getParam(req, 'id');

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const user = await User.findOne(
      { _id: userId },
      { savedMeasurements: { $elemMatch: { _id: id } } }
    );

    if (!user || !user.savedMeasurements || user.savedMeasurements.length === 0) {
      res.status(404).json({ message: 'Measurement not found' });
      return;
    }

    const m = user.savedMeasurements[0] as any;
    res.status(200).json({
      success: true,
      measurement: { ...m.toObject(), id: m._id.toString() },
    });
  } catch (error: any) {
    apiLogger.error('Error getting measurement:', error);
    res.status(500).json({ message: 'Error getting measurement' });
  }
};
