import type L from 'leaflet';
import type { Property } from '@/src/shared/types/models';
import { outOfAreaFallback, type OutOfAreaKind } from '../domain/outOfArea';

export interface ListInView {
    listProperties: Property[];
    /** Where the listings shown instead are, when the view holds none. */
    fallbackLocation: string | null;
    outOfArea: OutOfAreaKind | null;
}

interface View {
    drawnBounds: L.LatLngBounds | null;
    mapBounds: L.LatLngBounds | null;
    /** A phone whose filters were just reset lists everything. */
    showAll: boolean;
    isLoading: boolean;
}

/**
 * The matches the list shows: those in the drawn area, else those on the map,
 * else (with nothing in view) the promoted or nearest ones, said to be elsewhere.
 */
export function listInView(matches: Property[], { drawnBounds, mapBounds, showAll, isLoading }: View): ListInView {
    const everything: ListInView = { listProperties: matches, fallbackLocation: null, outOfArea: null };
    const within = (bounds: L.LatLngBounds) => matches.filter((p) => bounds.contains([p.lat, p.lng]));

    if (drawnBounds) {
        const drawn = within(drawnBounds);
        if (drawn.length > 0) return { ...everything, listProperties: drawn };
    }
    // While loading, "nothing in view" is not known yet.
    if (showAll || !mapBounds || isLoading || matches.length === 0) return everything;

    const inView = within(mapBounds);
    if (inView.length > 0) return { ...everything, listProperties: inView };

    const { lat, lng } = mapBounds.getCenter();
    const elsewhere = outOfAreaFallback(matches, { lat, lng });
    return { listProperties: elsewhere.listProperties, fallbackLocation: elsewhere.location, outOfArea: elsewhere.kind };
}
