import type { Request, Response } from 'express';
import { propertyLogger } from '../../../infrastructure/logging/logger';
import { mapClusters } from '../application/mapClusters';
import { askedOf } from './listingQuery';

/**
 * GET /api/properties/map-clusters?south=…&west=…&north=…&east=…&zoom=8&<filters of GET /api/properties>
 *
 * Public. Same filters as the listing search; values that do not parse are ignored.
 */
export const getMapClusters = async (req: Request, res: Response): Promise<void> => {
  try {
    res.json(await mapClusters(askedOf(req)));
  } catch (error) {
    propertyLogger.error('Map clusters failed:', error);
    res.status(500).json({ message: 'Could not count the listings on the map right now.' });
  }
};
