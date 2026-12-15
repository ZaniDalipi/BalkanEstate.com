import type { Property } from '@/src/shared/types';

/** A row of the "every listing of a kind" request, as the server sends it. */
export type SearchListingRow = Record<string, unknown>;

const time = (value: unknown): number | undefined => (value ? new Date(value as string).getTime() : undefined);

/**
 * A row read the way the rentals and villas pages have always read it: the row
 * as sent, plus the id, the seller's id, the dates as timestamps and a small
 * seller card. It is not `transformBackendProperty` (that one reads more
 * fields and fewer of these); merging the two is a separate decision, recorded
 * in MIGRATION_PROGRESS.md.
 *
 * `defaultListingType` fills a row that has none (the rentals page: 'rent').
 */
export function listingFromSearchRow(row: SearchListingRow, opts: { defaultListingType?: 'rent' } = {}): Property {
  const seller = row.sellerId as Record<string, unknown> | string | null | undefined;
  const sellerRecord = typeof seller === 'object' && seller !== null ? seller : undefined;
  return {
    ...row,
    id: (row.id || row._id) as string,
    sellerId: sellerRecord?.id || sellerRecord?._id || row.sellerId,
    ...(opts.defaultListingType ? { listingType: row.listingType || opts.defaultListingType } : {}),
    rentedAt: time(row.rentedAt),
    rentedUntil: time(row.rentedUntil),
    availableFrom: time(row.availableFrom),
    promotionStartDate: time(row.promotionStartDate),
    promotionEndDate: time(row.promotionEndDate),
    seller: seller ? {
      type: sellerRecord?.role === 'agent' ? 'agent' : 'private',
      name: (sellerRecord?.name as string) || '',
      avatarUrl: sellerRecord?.avatarUrl as string | undefined,
      phone: (sellerRecord?.phone as string) || '',
      agencyName: sellerRecord?.agencyName as string | undefined,
      agencyLogo: sellerRecord?.agencyLogo as string | undefined,
      agencyId: sellerRecord?.agencyId as string | undefined,
    } : { type: 'private' as const, name: '', phone: '' },
  } as unknown as Property;
}
