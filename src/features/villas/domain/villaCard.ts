/**
 * What a luxury villa card shows: its gallery, the amenity chips, the view and cancellation
 * labels, and the carousel geometry (swipe, neighbours). Pure.
 */
import type { Property } from '@/src/shared/types';
import type { SoftIconName } from '@/src/shared/illustrations/types';

export interface LabelKey { key: string; fallback: string }

/** View types and cancellation policies keyed to the same strings VillaFilters
 *  uses, so the card and the filter chips always read identically. */
export const VIEW_TYPE: Record<string, LabelKey & { icon: SoftIconName }> = {
  sea:      { icon: 'sea',      key: 'villas:filters.sea',        fallback: 'Sea View'      },
  mountain: { icon: 'mountain', key: 'villas:filters.mountain',   fallback: 'Mountain'      },
  park:     { icon: 'tree',     key: 'villas:filters.lakeForest', fallback: 'Lake / Forest' },
  city:     { icon: 'city',     key: 'villas:filters.cityView',   fallback: 'City View'     },
  garden:   { icon: 'flower',   key: 'villas:filters.gardenView', fallback: 'Garden View'   },
  street:   { icon: 'houses',   key: 'villas:filters.streetView', fallback: 'Street View'   },
};

export const CANCEL_LABEL: Record<string, LabelKey> = {
  flexible:         { key: 'villas:cancellation.flexible',      fallback: 'Flexible cancellation' },
  moderate:         { key: 'villas:cancellation.moderate',      fallback: 'Moderate policy'       },
  strict:           { key: 'villas:cancellation.strict',        fallback: 'Strict policy'         },
  'non-refundable': { key: 'villas:cancellation.nonRefundable', fallback: 'Non-refundable'        },
};

/** Hard cap on the card carousel. Kept in step with the dot row: every image
 *  the arrows/swipe can reach must have a dot, or the indicator lies. */
export const MAX_CARD_IMAGES = 6;

/** The main photo first, then the other photos without repeats, at most MAX_CARD_IMAGES. */
export const cardImages = (property: Pick<Property, 'imageUrl' | 'images'>): string[] => {
  const base = property.imageUrl ? [property.imageUrl] : [];
  const extras = (property.images || []).map(img => img.url).filter(Boolean);
  return [...base, ...extras.filter(u => !base.includes(u))].slice(0, MAX_CARD_IMAGES);
};

const MAX_CHIPS = 5;

/** Amenity chips in display order, at most five. Amenity entries are user-supplied and
 *  occasionally null/numeric, so they are coerced before matching. */
export const cardAmenityChips = (property: Property): (LabelKey & { icon: SoftIconName })[] => {
  const amenities: unknown[] = (property.amenities as unknown[]) || [];
  const hasAmenity = (needle: string) =>
    amenities.some(a => typeof a === 'string' && a.toLowerCase().includes(needle));
  const all: (false | undefined | (LabelKey & { icon: SoftIconName }))[] = [
    property.hasPool           && { icon: 'pool',     key: 'villas:filters.pool',          fallback: 'Pool' },
    property.hasGarden         && { icon: 'leaf',     key: 'villas:filters.garden',        fallback: 'Garden' },
    hasAmenity('sauna')        && { icon: 'spa',      key: 'villas:filters.sauna',         fallback: 'Sauna' },
    hasAmenity('wine')         && { icon: 'wine',     key: 'villas:filters.wineCellar',    fallback: 'Wine Cellar' },
    hasAmenity('panoramic')    && { icon: 'mountain', key: 'villas:filters.panoramic',     fallback: 'Panoramic' },
    property.breakfastIncluded && { icon: 'kitchen',  key: 'villas:amenities.breakfast',   fallback: 'Breakfast' },
    property.towelsIncluded    && { icon: 'bath',     key: 'villas:amenities.towels',      fallback: 'Towels' },
    property.parkingIncluded   && { icon: 'car',      key: 'villas:amenities.parking',     fallback: 'Parking' },
  ];
  return all.filter((c): c is LabelKey & { icon: SoftIconName } => Boolean(c)).slice(0, MAX_CHIPS);
};

/** A mostly-vertical drag is the page scrolling past the card, not a swipe. */
export const swipeDirection = (dx: number, dy: number): 1 | -1 | 0 =>
  Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.4 ? 0 : dx > 0 ? 1 : -1;

/** The image next to the current one, either side, wrapping round. */
export const isNeighbourImage = (i: number, current: number, count: number): boolean =>
  Math.abs(i - current) <= 1
  || (current === 0 && i === count - 1)
  || (current === count - 1 && i === 0);
