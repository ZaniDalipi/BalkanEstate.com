import type { Types } from 'mongoose';
import Property from '../../../models/Property';
import type { Grid, MapGroup } from '../domain/mapGrid';
import { COLLATION } from './listingRepository';

type Condition = Record<string, unknown>;

export type FoundGroup = MapGroup & { firstId: Types.ObjectId };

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
