import type { Property } from '@/types';

export type PhoneDeal = 'buy' | 'rent';

/** The listings the phone shows under Buy or Rent: only active ones that have a photo to show. */
export const phoneListings = (properties: readonly Property[], deal: PhoneDeal, max = 6): Property[] =>
  properties
    .filter((p) => p.status === 'active' && !!p.imageUrl && (deal === 'rent' ? p.listingType === 'rent' : p.listingType !== 'rent'))
    .slice(0, max);

/** The deals there is something to show for, so the phone never offers a tab that lists nothing. */
export const availableDeals = (properties: readonly Property[]): PhoneDeal[] =>
  (['buy', 'rent'] as const).filter((deal) => phoneListings(properties, deal, 1).length > 0);
