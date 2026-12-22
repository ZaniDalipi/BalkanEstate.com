import type { Types } from 'mongoose';
import Property from '../../../models/Property';
import { PROPERTY_LIST_PROJECTION, PROPERTY_LIST_SELLER_FIELDS } from '../../../services/propertyListing/propertyListQuery';
import type { Grid, MapGroup } from '../domain/mapGrid';

type Condition = Record<string, unknown>;

/** The searches' text comparisons ignore case, and their indexes are built the same way. */
const COLLATION = { locale: 'en', strength: 2 };

export type FoundGroup = MapGroup & { firstId: Types.ObjectId };

/** Listings for the public cards, at most `limit`. */
export const findListings = (conditions: Condition[], limit: number): Promise<any[]> =>
  Property.find({ $and: conditions })
    .select(PROPERTY_LIST_PROJECTION)
    .populate('sellerId', PROPERTY_LIST_SELLER_FIELDS)
    .collation(COLLATION)
    .limit(limit)
    .lean()
    .exec();

/** Counts the matching listings per grid cell. */
export async function countByCell(conditions: Condition[], grid: Grid): Promise<FoundGroup[]> {
  // Aggregations skip the schema, so ids and numbers sent as text are cast here.
  const filter = Property.find().cast(Property, { $and: conditions });
  const rows = await Property.aggregate([
    { $match: filter },
    { $match: { lat: { $type: 'number' }, lng: { $type: 'number' } } },
    {
      $group: {
        _id: { y: { $floor: { $divide: ['$lat', grid.lat] } }, x: { $floor: { $divide: ['$lng', grid.lng] } } },
        count: { $sum: 1 },
        lat: { $avg: '$lat' },
        lng: { $avg: '$lng' },
        south: { $min: '$lat' },
        west: { $min: '$lng' },
        north: { $max: '$lat' },
        east: { $max: '$lng' },
        firstId: { $first: '$_id' },
      },
    },
    { $project: { _id: 0 } },
  ]).collation(COLLATION);
  return rows as FoundGroup[];
}
