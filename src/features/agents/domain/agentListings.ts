/** The profile's listings tab and map: filtering by sale or rent, and where each listing sits. */

export type ListingTypeFilter = 'all' | 'sale' | 'rent';
export type ListingStatus = 'active' | 'sold' | 'rented' | string;

interface Listed {
  listingType?: string;
  lat?: number | null;
  lng?: number | null;
  status?: ListingStatus;
}

/** A listing without a type counts as for sale. */
export const listingTypeOf = (p: Pick<Listed, 'listingType'>): string => p.listingType || 'sale';

export const ofListingType = <P extends Listed>(list: P[], filter: ListingTypeFilter): P[] =>
  (filter === 'all' ? list : list.filter(p => listingTypeOf(p) === filter));

/** How many listings are for sale and for rent (the filter shows only when there are both). */
export const listingTypeCounts = (list: Listed[]): { all: number; sale: number; rent: number } => ({
  all: list.length,
  sale: list.filter(p => listingTypeOf(p) === 'sale').length,
  rent: list.filter(p => p.listingType === 'rent').length,
});

/** The listings that have a map position. */
export const withPosition = <P extends Listed>(list: P[]): P[] => list.filter(p => p.lat && p.lng);

/** The marker colour of a listing on the map: red sold, orange rented, green otherwise. */
export const markerColorOf = (status: ListingStatus | undefined): 'red' | 'orange' | 'green' =>
  (status === 'sold' ? 'red' : status === 'rented' ? 'orange' : 'green');
