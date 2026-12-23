import Property from '../../../models/Property';
import { PROPERTY_LIST_PROJECTION, PROPERTY_LIST_SELLER_FIELDS } from '../../../services/propertyListing/propertyListQuery';

type Condition = Record<string, unknown>;

/** The searches' text comparisons ignore case, and their indexes are built the same way. */
export const COLLATION = { locale: 'en', strength: 2 };

interface Page {
  sort?: Record<string, 1 | -1>;
  skip?: number;
}

/** Listings for the public cards, at most `limit`. */
export const findListings = (conditions: Condition[], limit: number, { sort = {}, skip = 0 }: Page = {}): Promise<any[]> =>
  Property.find({ $and: conditions })
    .select(PROPERTY_LIST_PROJECTION)
    .populate('sellerId', PROPERTY_LIST_SELLER_FIELDS)
    .collation(COLLATION)
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .lean()
    .exec();

export const countListings = (conditions: Condition[]): Promise<number> =>
  Property.countDocuments({ $and: conditions }).collation(COLLATION).exec();

/** Every listing there is, from the collection's own figures. */
export const countAll = (): Promise<number> => Property.estimatedDocumentCount().exec();
