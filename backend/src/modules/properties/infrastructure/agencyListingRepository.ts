import Property from '../../../models/Property';
import { PROPERTY_LIST_PROJECTION, PROPERTY_LIST_SELLER_FIELDS } from '../../../services/propertyListing/propertyListQuery';
import type { CountRow, FigureRow } from '../domain/agencyListingFigures';
import { PUBLIC_STATUSES } from '../domain/searchConditions';

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

type Condition = Record<string, unknown>;

interface Page {
  sort: Record<string, 1 | -1>;
  skip: number;
  limit: number;
}

/** An agency's page shows only what was listed in the agent role. */
const listedBy = (sellerIds: readonly unknown[]) => ({ sellerId: { $in: sellerIds }, createdAsRole: 'agent' });

/** Status and kind, by which listings are counted. */
const STATUS_AND_KIND = { status: '$status', isRent: { $eq: ['$listingType', 'rent'] } };

/**
 * One page of an agency's listings. No collation: status and kind are exact
 * values, and the `sellerId, status` index is built without one.
 */
export const findAgencyListings = (sellerIds: readonly unknown[], conditions: Condition[], { sort, skip, limit }: Page): Promise<any[]> =>
  Property.find({ $and: [listedBy(sellerIds), ...conditions] })
    .select(PROPERTY_LIST_PROJECTION)
    .populate('sellerId', PROPERTY_LIST_SELLER_FIELDS)
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .lean()
    .exec();

/** How many meet the conditions, per status and kind. `sellerIds` must be ObjectIds. */
export const countAgencyListings = (sellerIds: readonly unknown[], conditions: Condition[]): Promise<CountRow[]> =>
  Property.aggregate<CountRow>([
    { $match: { $and: [listedBy(sellerIds), { status: { $in: PUBLIC_STATUSES } }, ...conditions] } },
    { $group: { _id: STATUS_AND_KIND, count: { $sum: 1 } } },
  ]).exec();

/** `field` of the listings that have both coordinates; 0,0 stands for "not placed". */
const placed = (field: '$lat' | '$lng') => ({ $cond: [{ $and: ['$lat', '$lng'] }, field, null] });

/** An agency's listings added up per status and kind. `sellerIds` must be ObjectIds. */
export const sumAgencyListings = (sellerIds: readonly unknown[]): Promise<FigureRow[]> =>
  Property.aggregate<FigureRow>([
    { $match: { ...listedBy(sellerIds), status: { $in: PUBLIC_STATUSES } } },
    {
      $group: {
        _id: STATUS_AND_KIND,
        count: { $sum: 1 },
        recent: { $sum: { $cond: [{ $gte: ['$soldAt', new Date(Date.now() - YEAR_MS)] }, 1, 0] } },
        priced: { $sum: { $cond: [{ $gt: ['$price', 0] }, 1, 0] } },
        priceSum: { $sum: '$price' },
        minPrice: { $min: { $cond: [{ $gt: ['$price', 0] }, '$price', null] } },
        maxPrice: { $max: { $cond: [{ $gt: ['$price', 0] }, '$price', null] } },
        south: { $min: placed('$lat') },
        west: { $min: placed('$lng') },
        north: { $max: placed('$lat') },
        east: { $max: placed('$lng') },
        types: { $addToSet: '$propertyType' },
      },
    },
  ]).exec();
