import { useCallback, useState } from 'react';
import type { Filters, SearchPageState } from '@/types';
import { serializeBounds, type CornerBounds } from '../../../domain/mapBounds';

/**
 * Drawing an area on the map. Starting (or cancelling) a drawing clears the
 * old area and the draw hint; a finished drawing becomes the area searched,
 * and the typed text is dropped from the search, since the area now says where.
 */
export function useDrawing(
    filters: Filters,
    updateSearchPageState: (patch: Partial<SearchPageState>) => void,
    setShowDrawHint: (shown: boolean) => void,
) {
    const [isDrawing, setIsDrawing] = useState(false);

    const toggleDrawing = useCallback(() => {
        updateSearchPageState({ drawnBoundsJSON: null });
        setIsDrawing(prev => !prev);
        setShowDrawHint(false);
    }, [updateSearchPageState, setShowDrawHint]);

    const handleClearDrawnArea = useCallback(() => {
        updateSearchPageState({ drawnBoundsJSON: null, activeFilters: filters });
    }, [updateSearchPageState, filters]);

    const handleDrawComplete = useCallback((bounds: CornerBounds | null) => {
        updateSearchPageState({ drawnBoundsJSON: bounds ? serializeBounds(bounds) : null, activeFilters: { ...filters, query: '' } });
        setIsDrawing(false);
    }, [updateSearchPageState, filters]);

    return { isDrawing, toggleDrawing, handleClearDrawnArea, handleDrawComplete };
}
