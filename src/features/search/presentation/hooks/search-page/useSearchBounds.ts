import { useMemo } from 'react';
import L from 'leaflet';
import { boxCentre, parseBoundsJSON, type BoundsBox } from '../../../domain/mapBounds';

const toLeaflet = (box: BoundsBox | null): L.LatLngBounds | null =>
    box ? L.latLngBounds([box.sw.lat, box.sw.lng], [box.ne.lat, box.ne.lng]) : null;

/**
 * The stored map view and drawn area as the map component takes them
 * (Leaflet bounds), plus where the map is looking as a plain point.
 *
 * The omnibox uses that point to break ties between same-named places:
 * someone looking at the Montenegrin coast who types "Bar" means the town
 * they can see, not a village four countries away.
 */
export function useSearchBounds(mapBoundsJSON: string | null, drawnBoundsJSON: string | null) {
    const viewBox = useMemo(() => parseBoundsJSON(mapBoundsJSON), [mapBoundsJSON]);
    const mapBounds = useMemo(() => toLeaflet(viewBox), [viewBox]);
    const drawnBounds = useMemo(() => toLeaflet(parseBoundsJSON(drawnBoundsJSON)), [drawnBoundsJSON]);
    const mapCentre = useMemo(() => (viewBox ? boxCentre(viewBox) : null), [viewBox]);
    return { mapBounds, drawnBounds, mapCentre };
}
