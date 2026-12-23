import type { Property } from '@/src/shared/types';

/** The lowest price among the listed villas ("from €X" in the results bar), if any. */
export function lowestListedPrice(properties: Property[]): number | null {
    if (properties.length === 0) return null;
    const prices = properties.map(p => p.price).filter(Boolean);
    return prices.length > 0 ? Math.min(...prices) : null;
}
