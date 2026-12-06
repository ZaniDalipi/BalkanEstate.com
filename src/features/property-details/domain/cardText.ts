import type { Property } from '@/src/shared/types';

/**
 * The photo's alt text, from only the facts the listing has: imported listings often lack
 * rooms or a city, and "undefined bed, 0 bath" helps no one.
 */
export function cardAltText(property: Property, typeLabel: string, isRental: boolean): string {
  const rooms = [property.beds ? `${property.beds} bed` : '', property.baths ? `${property.baths} bath` : ''].filter(Boolean).join(', ');
  const place = property.city || property.country ? ` in ${[property.city, property.country].filter(Boolean).join(', ')}` : '';
  return [property.title || typeLabel, rooms, `${typeLabel} for ${isRental ? 'rent' : 'sale'}${place}`].filter(Boolean).join(' - ');
}

/** The card's title: the listing's own, or "<n>-Bed <type> <for rent/sale>". */
export function cardTitle(property: Property, typeLabel: string, dealLabel: string): string {
  const beds = property.beds ?? 0;
  return property.title || `${beds > 0 ? beds + '-Bed ' : ''}${typeLabel} ${dealLabel}`;
}
