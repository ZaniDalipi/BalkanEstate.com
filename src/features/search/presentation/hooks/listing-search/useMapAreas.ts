import { useCallback, useState } from 'react';
import { serializeBounds, type CornerBounds } from '../../../domain/mapBounds';
import { useSearchBounds } from '../search-page/useSearchBounds';

/**
 * The map's two areas: the view the map shows (the list follows it) and an
 * area drawn by hand (it wins over the view). Both are kept as the JSON saved
 * searches store, and handed to the map as Leaflet bounds.
 */
export function useMapAreas() {
    const [mapBoundsJSON, setMapBoundsJSON] = useState<string | null>(null);
    const [drawnBoundsJSON, setDrawnBoundsJSON] = useState<string | null>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const { mapBounds, drawnBounds, mapCentre } = useSearchBounds(mapBoundsJSON, drawnBoundsJSON);

    /** The map moved: the list follows the new view. */
    const handleMapMove = useCallback((bounds: CornerBounds, _center?: unknown) => {
        setMapBoundsJSON(serializeBounds(bounds));
    }, []);

    const setDrawnArea = useCallback((bounds: CornerBounds | null) => {
        setDrawnBoundsJSON(bounds ? serializeBounds(bounds) : null);
    }, []);

    const clearDrawnArea = useCallback(() => setDrawnBoundsJSON(null), []);

    /** Starting a new drawing replaces the old area; cancelling clears it too. */
    const toggleDrawing = useCallback(() => {
        setDrawnBoundsJSON(null);
        setIsDrawing(prev => !prev);
    }, []);

    const stopDrawing = useCallback(() => setIsDrawing(false), []);

    return { mapBounds, drawnBounds, mapCentre, handleMapMove, setDrawnArea, clearDrawnArea, isDrawing, toggleDrawing, stopDrawing };
}
