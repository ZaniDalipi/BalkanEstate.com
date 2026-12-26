import type { AgencyListingCounts } from '@/src/shared/types/agency.types';
import type { PropertyType } from '@/src/shared/types/property.types';

export const LISTING_STATUSES = ['active', 'sold', 'rented'] as const;
export const LISTING_KINDS = ['all', 'sale', 'rent'] as const;
export const LISTING_SORTS = ['newest', 'price_asc', 'price_desc', 'area_desc'] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];
export type ListingKind = (typeof LISTING_KINDS)[number];
export type ListingSort = (typeof LISTING_SORTS)[number];

export const LISTINGS_PER_PAGE = 20;

/** Which of an agency's listings are shown. */
export interface ListingChoice {
  status: ListingStatus;
  kind: ListingKind;
  page: number;
  sort: ListingSort;
  q: string;
  type: PropertyType | null;
  minPrice: number | null;
  maxPrice: number | null;
  beds: number | null;
}

/** The choices that leave some listings out, as nothing chosen. */
export const NO_FILTERS = { q: '', type: null, minPrice: null, maxPrice: null, beds: null } as const;

export const isNarrowed = ({ q, type, minPrice, maxPrice, beds }: ListingChoice): boolean =>
  q.trim() !== '' || [type, minPrice, maxPrice, beds].some((value) => value !== null);

export const isPriceRangeReversed = ({ minPrice, maxPrice }: Pick<ListingChoice, 'minPrice' | 'maxPrice'>): boolean =>
  minPrice !== null && maxPrice !== null && maxPrice > 0 && minPrice > maxPrice;

/** The query of `GET /agencies/:id/listings`. */
export function listingsRequest({ status, kind, page, sort, q, type, minPrice, maxPrice, beds }: ListingChoice): string {
  const params = new URLSearchParams({ status, page: String(page), limit: String(LISTINGS_PER_PAGE) });
  const chosen = {
    listingType: kind === 'all' ? null : kind,
    sortBy: sort === 'newest' ? null : sort,
    query: q.trim(),
    propertyType: type,
    minPrice,
    maxPrice,
    beds,
  };
  for (const [name, value] of Object.entries(chosen)) if (value) params.set(name, String(value));
  return params.toString();
}

export function countOf(counts: AgencyListingCounts, status: ListingStatus, kind: ListingKind = 'all'): number {
  const { sale, rent } = counts[status];
  return kind === 'all' ? sale + rent : counts[status][kind];
}

export const totalListings = (counts: AgencyListingCounts): number =>
  LISTING_STATUSES.reduce((sum, status) => sum + countOf(counts, status), 0);

/** Choosing between sale and rent only helps an agency that does both. */
export const offersBothKinds = (counts: AgencyListingCounts): boolean =>
  (['sale', 'rent'] as const).every((kind) => LISTING_STATUSES.some((status) => counts[status][kind] > 0));

/** How many cards the page will hold, so its placeholders take up the same room. */
export function cardsOnPage(counts: AgencyListingCounts | undefined, { status, kind, page }: ListingChoice): number {
  if (!counts) return 6;
  const left = countOf(counts, status, kind) - (page - 1) * LISTINGS_PER_PAGE;
  return Math.min(LISTINGS_PER_PAGE, Math.max(1, left));
}
