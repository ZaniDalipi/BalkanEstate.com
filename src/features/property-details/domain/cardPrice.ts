import type { Property } from '@/src/shared/types';

/** A rental's price per day: monthly prices over 30 days, weekly over 7; none for daily rentals. */
export function pricePerDay(property: Pick<Property, 'price' | 'rentPeriod'>): number | null {
  if (property.rentPeriod === 'daily') return null;
  return Math.round(property.price / (property.rentPeriod === 'weekly' ? 7 : 30));
}

/** A sale's price per m², when it has an area and is not land. */
export function pricePerSquareMetre(property: Pick<Property, 'price' | 'sqft' | 'propertyType'>): number | null {
  const area = property.sqft ?? 0;
  if (area <= 0 || property.propertyType === 'land') return null;
  return Math.round(property.price / area);
}

/** The photos a card pages through: the main image first, then the others, at most 10. */
export function cardImageUrls(property: Pick<Property, 'imageUrl' | 'images'>): string[] {
  const base = property.imageUrl ? [property.imageUrl] : [];
  const extras = (property.images || []).map(img => img.url).filter(Boolean);
  return [...base, ...extras.filter(u => !base.includes(u))].slice(0, 10);
}

/** Every photo the detail page shows, for warming its gallery from the card. */
export function detailImageUrls(property: Pick<Property, 'imageUrl' | 'images'>): string[] {
  return [property.imageUrl, ...(property.images || []).map(img => img.url)].filter(Boolean);
}
