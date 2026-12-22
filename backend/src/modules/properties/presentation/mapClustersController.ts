import type { Request, Response } from 'express';
import { propertyLogger } from '../../../utils/logger';
import { mapClusters } from '../application/mapClusters';

/**
 * GET /api/properties/map-clusters?south=…&west=…&north=…&east=…&zoom=8&<filters of GET /api/properties>
 *
 * Public. Same filters as the listing search; values that do not parse are ignored.
 */
export const getMapClusters = async (req: Request, res: Response): Promise<void> => {
  try {
    res.json(await mapClusters(req.query as Record<string, unknown>));
  } catch (error) {
    propertyLogger.error('Map clusters failed:', error);
    res.status(500).json({ message: 'Could not count the listings on the map right now.' });
  }
};
