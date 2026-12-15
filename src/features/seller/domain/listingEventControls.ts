import type { Property } from '@/src/shared/types';

export interface ListingEventControlsShown {
  openHouse: boolean;
  auction: boolean;
}

/**
 * Which event controls a seller's listing card offers. Open houses need a
 * live listing people can find; an auction only makes sense for a home for
 * sale that is not sold or rented yet (a pending or draft one can get its
 * auction ready before it goes live).
 */
export function showsListingEventControls(p: Pick<Property, 'status' | 'listingType'>): ListingEventControlsShown {
  const finished = p.status === 'sold' || p.status === 'rented';
  return {
    openHouse: p.status === 'active',
    auction: p.listingType !== 'rent' && !finished,
  };
}
