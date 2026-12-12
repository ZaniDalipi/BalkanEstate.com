/**
 * Where the calculator's starting price comes from. A listing price is used
 * only when it is a real number in EUR; a negotiable, on-request or non-EUR
 * price is never relabelled or invented — the user is asked to enter one.
 */
export interface ListingPrice {
  price?: number | null;
  currency?: string | null;
  isNegotiable?: boolean | null;
}

export type PriceSource =
  | { kind: 'listing'; eur: number }
  | { kind: 'needsInput'; reason: 'negotiable' | 'onRequest' | 'nonEur' | 'none' };

export function resolveListingPrice(listing: ListingPrice | null | undefined): PriceSource {
  if (!listing) return { kind: 'needsInput', reason: 'none' };
  if (listing.isNegotiable) return { kind: 'needsInput', reason: 'negotiable' };
  const price = listing.price;
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) {
    return { kind: 'needsInput', reason: 'onRequest' };
  }
  const currency = (listing.currency ?? 'EUR').trim().toUpperCase();
  if (currency !== '' && currency !== 'EUR' && currency !== '€') return { kind: 'needsInput', reason: 'nonEur' };
  return { kind: 'listing', eur: price };
}
