import { useEffect, useMemo, useRef } from 'react';
import { parseAsFloat, useQueryStates } from 'nuqs';
import { isOwnPlace, isSamePosition, linkPosition, type MapPosition } from '../../domain/mapPosition';

const NOWHERE = { lat: null, lng: null, zoom: null };

/**
 * Keeps the link pointing at what the map shows, so a reload or a shared link
 * opens there. Moving the map is not a step Back undoes: it replaces.
 */
export function useLinkedPosition(position: MapPosition | null, userLocation: [number, number] | null): void {
    const [params, setParams] = useQueryStates({ lat: parseAsFloat, lng: parseAsFloat, zoom: parseAsFloat });
    const opening = useRef<MapPosition | null>(null);
    const shown = useMemo(() => (position ? linkPosition(position) : null), [position]);

    useEffect(() => {
        if (!shown) return;
        // Where the map happens to open says nothing the plain link does not.
        opening.current ??= shown;
        const { lat, lng, zoom } = params;
        const inLink = lat !== null && lng !== null && zoom !== null ? { lat, lng, zoom } : null;
        if (!inLink && isSamePosition(shown, opening.current)) return;
        if (isOwnPlace(shown, userLocation)) {
            if (inLink) void setParams(NOWHERE, { history: 'replace' });
        } else if (!isSamePosition(shown, inLink)) {
            void setParams({ ...shown }, { history: 'replace' });
        }
    }, [shown, params, userLocation, setParams]);
}
