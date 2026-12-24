import Property from '../infrastructure/models/Property';
import { boundingBox, distanceMeters } from '../domain/areaPricesService';
import { PROPERTY_LIST_PROJECTION, PROPERTY_LIST_SELLER_FIELDS, attachAgencyLogos } from '../infrastructure/propertyListQuery';
import { NEARBY_WINDOW_DAYS, nearestWithin, type NearbyQuery } from '../domain/nearbyEventRules';

/** Enough candidates from the box to fill a short list after the circle check. */
const CANDIDATES = 60;

/**
 * Live listings with an open house or auction in the next
 * `NEARBY_WINDOW_DAYS` within `radiusKm` of the visitor, nearest first.
 * `nextEventAt` is indexed; the box narrows by location before the exact
 * circle is checked here.
 */
export async function findNearbyEvents({ lat, lng, radiusKm }: NearbyQuery, now: Date) {
  const box = boundingBox(lat, lng, radiusKm);
  const rows = await Property.find({
    status: 'active',
    nextEventAt: { $gte: now, $lte: new Date(now.getTime() + NEARBY_WINDOW_DAYS * 86_400_000) },
    lat: { $gte: box.minLat, $lte: box.maxLat },
    lng: { $gte: box.minLng, $lte: box.maxLng },
  })
    .select(PROPERTY_LIST_PROJECTION)
    .populate('sellerId', PROPERTY_LIST_SELLER_FIELDS)
    .sort({ nextEventAt: 1 })
    .limit(CANDIDATES)
    .lean();
  const nearest = nearestWithin(rows as Array<(typeof rows)[number] & { lat?: number; lng?: number }>, { lat, lng }, radiusKm, distanceMeters);
  await attachAgencyLogos(nearest);
  return nearest;
}
