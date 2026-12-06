import type { Property } from '@/src/shared/types';
import { isRentalExpired } from './rentalStatus';

/** A listing counts as new for its first three days. */
const NEW_FOR_MS = 3 * 24 * 60 * 60 * 1000;

export interface CardFlags {
  isNew: boolean;
  isSold: boolean;
  /** Rented and still within its rental period. */
  isRented: boolean;
  isRental: boolean;
  isActivelyPromoted: boolean;
  /** The promotion tier while the promotion runs, otherwise null. */
  promotionTier: Property['promotionTier'] | null;
  isLuxuryVilla: boolean;
}

/** What a listing card marks the listing as, at `now`. */
export function cardFlags(property: Property, now: number = Date.now()): CardFlags {
  const isActivelyPromoted = !!(property.isPromoted && property.promotionEndDate && property.promotionEndDate > now);
  return {
    isNew: !!(property.createdAt && now - property.createdAt < NEW_FOR_MS),
    isSold: property.status === 'sold',
    isRented: property.status === 'rented' && !isRentalExpired(property, now),
    isRental: (property.listingType || 'sale') === 'rent',
    isActivelyPromoted,
    promotionTier: isActivelyPromoted ? property.promotionTier : null,
    isLuxuryVilla: property.propertyType === 'luxury-villa',
  };
}

/** How the card's price compares with the listing's first price. */
export function priceTrend(property: Pick<Property, 'originalPrice' | 'price'>): 'down' | 'up' | null {
  if (!property.originalPrice) return null;
  if (property.originalPrice > property.price) return 'down';
  if (property.originalPrice < property.price) return 'up';
  return null;
}
