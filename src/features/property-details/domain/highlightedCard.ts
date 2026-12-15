import type { Property } from '@/src/shared/types';

/** The photos a promoted card cycles through: the first five, or the main image. */
export function highlightImageUrls(property: Pick<Property, 'images' | 'imageUrl'>): string[] {
  const images = property.images?.slice(0, 5) || [];
  return images.length > 0
    ? images.map(img => (typeof img === 'string' ? img : img.url))
    : [property.imageUrl];
}

/** How many photos the listing has (the card itself only cycles the first five). */
export const highlightImageCount = (property: Pick<Property, 'images'>, shown: number) =>
  Math.max(property.images?.length || 0, shown);

/**
 * The slides kept mounted: the one on screen, the one fading out and the next one.
 * Mounting all of them (×5 cards) decoded ~25 large photos at once, enough to get the
 * page killed on an iPhone.
 */
export const mountedSlides = (current: number, previous: number, count: number) =>
  new Set([current, previous, (current + 1) % count]);

