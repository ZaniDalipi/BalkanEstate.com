import type { Property } from '@/src/shared/types';

/**
 * The listings loaded for the whole app and the owner's changes to them: pure
 * list operations (moved from the app-wide reducer, same results).
 */
const mapOne = (list: Property[], id: string, change: (p: Property) => Property) =>
  list.map((p) => (p.id === id ? change(p) : p));

/** A new listing goes first, so it is visible. */
export const withListing = (list: Property[], property: Property) => [property, ...list];
export const replacedListing = (list: Property[], property: Property) => mapOne(list, property.id, () => property);
export const renewedListing = (list: Property[], id: string, now: number) => mapOne(list, id, (p) => ({ ...p, lastRenewed: now }));
export const soldListing = (list: Property[], id: string) => mapOne(list, id, (p) => ({ ...p, status: 'sold' }));
export const rentedListing = (list: Property[], id: string, rentedAt?: number, rentedUntil?: number) =>
  mapOne(list, id, (p) => ({ ...p, status: 'rented', rentedAt, rentedUntil }));
export const availableListing = (list: Property[], id: string) =>
  mapOne(list, id, (p) => ({ ...p, status: 'active', rentedAt: undefined, rentedUntil: undefined }));
export const withoutListing = (list: Property[], id: string) => list.filter((p) => p.id !== id);
