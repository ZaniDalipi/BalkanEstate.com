import type { ListingType, Property, Seller } from '@/src/shared/types';

/** A date as the API sends it: an ISO string (or, from older code paths, epoch ms). */
export type DateLike = string | number | Date;

/** The seller as the API populates it on a listing (`sellerId` is the populated user). */
export interface PropertySellerRecord {
  id?: string;
  _id?: string;
  name?: string;
  phone?: string;
  avatarUrl?: string;
  avatarOptions?: Seller['avatarOptions'];
  gender?: Seller['gender'];
  agencyName?: string;
  agencyLogo?: string;
  agencyId?: string;
  agentId?: string;
}

type RecordDates = 'soldAt' | 'rentedAt' | 'rentedUntil' | 'createdAt' | 'lastRenewed' | 'availableFrom'
  | 'promotionStartDate' | 'promotionEndDate' | 'sourceFetchedAt' | 'priceReducedAt';

/**
 * A listing as the API returns it: the client's `Property` fields, with Mongo's `_id`,
 * the populated seller in `sellerId`, and dates as strings. Every field may be missing:
 * the same mapper also reads partial rows (an imported draft's preview, a market page row).
 */
export type PropertyRecord = Partial<Omit<Property, 'id' | 'sellerId' | 'seller' | 'listingType' | 'createdAsRole' | RecordDates>> & {
  id?: string;
  /** The role the listing was posted as, as the API spells it ('agent', 'private_seller'). */
  createdAsRole?: string;
  _id?: string;
  sellerId?: string | PropertySellerRecord | null;
  listingType?: ListingType;
} & Partial<Record<RecordDates, DateLike>>;

/** The body sent to create or update a listing. */
export type PropertyPayload = Record<string, unknown>;
