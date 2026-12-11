import { VILLA_DESTINATIONS } from '@/src/features/home';

/**
 * Derived from the one destination list rather than hand-written here.
 *
 * This used to be its own array of six, which drifted: it still pointed at
 * `destinations.julianAlps` and `destinations.pirinMountains` after both were
 * dropped from the shared list, and Julian Alps searched Bled — in Slovenia,
 * which is not one of the ten countries the platform covers. Deriving means a
 * destination added or renamed in one place cannot leave a dead chip here.
 *
 * One per country, in list order, so the row stays a spread of the region
 * instead of six neighbouring towns — and stays a sensible length now that the
 * shared list runs to dozens of entries.
 */
export const DESTINATIONS = (() => {
    const seen = new Set<string>();
    return VILLA_DESTINATIONS.filter(d => {
        if (seen.has(d.country)) return false;
        seen.add(d.country);
        return true;
    }).map(d => ({
        labelKey: `destinations.${d.id}` as const,
        fallback: d.fallback,
        query: d.query,
        center: d.center as [number, number],
        zoom: d.zoom,
    }));
})();

export type HeroDestination = typeof DESTINATIONS[number];
