import { Request, Response } from 'express';
import { parseNearbyQuery } from '../services/listingEvents/nearbyEventRules';
import { findNearbyEvents } from '../services/listingEvents/nearbyEvents';
import { sanitizeProperty } from '../utils/responseSanitizer';
import { propertyLogger } from '../infrastructure/logging/logger';

/**
 * @desc    Homes with an open house or auction coming up near the visitor
 * @route   GET /api/properties/events/nearby?lat=&lng=&radiusKm=
 * @access  Public. The browser rounds the position to ~1 km; it is not stored.
 */
export const getNearbyListingEvents = async (req: Request, res: Response): Promise<void> => {
  const query = parseNearbyQuery(req.query as Record<string, unknown>);
  if (query.ok === false) {
    res.status(400).json({ message: 'Validation failed', errors: [{ field: 'location', message: query.error }] });
    return;
  }
  try {
    const rows = await findNearbyEvents(query.value, new Date());
    res.json({
      properties: rows.map((p) => ({ ...sanitizeProperty(p, 'list'), distanceKm: p.distanceKm })),
    });
  } catch (error) {
    propertyLogger.error('Nearby listing events error:', error);
    res.status(500).json({ message: 'Error finding nearby open houses and auctions' });
  }
};
