/** What the site-wide listing events may say. Pure, so the rules can be tested without a server. */

/** Only public fields, so no contact details or internal data of a populated record can slip through. */
const PUBLIC_FIELDS = [
  'title', 'price', 'currency', 'listingType', 'status', 'propertyType', 'address', 'city', 'country', 'description',
  'bedrooms', 'bathrooms', 'area', 'imageUrl', 'images', 'location', 'features', 'createdAt', 'updatedAt',
] as const;

export type ListingRecord = Partial<Record<(typeof PUBLIC_FIELDS)[number] | '_id' | 'sellerId' | 'villaApprovalStatus', unknown>>;

const PUBLIC_STATUSES: ReadonlySet<unknown> = new Set(['active', 'sold', 'rented']);

/** Drafts, listings under review and villas that were not approved are only their owner's business. */
export const isPublicListing = (listing: ListingRecord | null | undefined): boolean =>
  !!listing && PUBLIC_STATUSES.has(listing.status) &&
  !(listing.propertyType === 'luxury-villa' && ['pending', 'rejected'].includes(String(listing.villaApprovalStatus)));

export const ownerOf = (listing: ListingRecord): string | undefined => {
  const seller = listing.sellerId;
  if (!seller) return undefined;
  const nested = typeof seller === 'object' && '_id' in seller ? (seller as { _id: unknown })._id : seller;
  return String(nested);
};

export const publicListing = (listing: ListingRecord): Record<string, unknown> => ({
  id: String(listing._id),
  ...Object.fromEntries(PUBLIC_FIELDS.map((field) => [field, listing[field]])),
  sellerId: ownerOf(listing),
});

const COUNTERS = /^(views|saves|inquiries|updatedAt|viewStats)(\.|$)/;

/** A view or a save is no news: without this every page view would be announced to everybody. */
export const isOnlyCounting = (updatedFields: Record<string, unknown> | undefined): boolean => {
  const fields = Object.keys(updatedFields ?? {});
  return fields.length > 0 && fields.every((field) => COUNTERS.test(field));
};
