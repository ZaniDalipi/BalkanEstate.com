import { useCallback, useState } from 'react';
import type L from 'leaflet';
import { initialFilters, type Filters, type SavedSearch } from '@/types';
import { generateSearchName, generateSearchNameFromCoords } from '@/services/geminiService';
import { serializeBounds } from '../../../domain/mapBounds';
import { newSavedSearch, saveSource } from '../../../domain/savedSearchDraft';

interface SaveSearchInput {
    isAuthenticated: boolean;
    openSignUp: () => void;
    addSavedSearch: (search: SavedSearch) => Promise<unknown>;
    filters: Filters;
    drawnBounds: L.LatLngBounds | null;
    mapBounds: L.LatLngBounds | null;
    showToast: (message: string, type: 'success' | 'error') => void;
}

/** Name the area after the place at its centre. */
const nameArea = (bounds: L.LatLngBounds) => {
    const centre = bounds.getCenter();
    return generateSearchNameFromCoords(centre.lat, centre.lng, bounds);
};

/**
 * "Save search": a visitor is asked to sign up first. What is saved follows
 * `saveSource`: the drawn area (with the filters, or alone for "save area"),
 * else the form, else the map view as "Area near …".
 */
export function useSaveSearch({ isAuthenticated, openSignUp, addSavedSearch, filters, drawnBounds, mapBounds, showToast }: SaveSearchInput) {
    const [isSaving, setIsSaving] = useState(false);

    const handleSaveSearch = useCallback(async (isAreaOnly: boolean = false) => {
        if (!isAuthenticated) {
            openSignUp();
            return;
        }
        const source = saveSource(!!drawnBounds, filters, !!mapBounds);
        if (!source) {
            showToast('Cannot save an empty search. Please add some criteria or move to an area on the map.', 'error');
            return;
        }
        setIsSaving(true);
        try {
            const now = Date.now();
            let search: SavedSearch;
            if (source === 'drawn' && drawnBounds) {
                search = newSavedSearch({
                    name: await nameArea(drawnBounds),
                    filters: isAreaOnly ? initialFilters : filters,
                    drawnBoundsJSON: serializeBounds(drawnBounds),
                }, now);
            } else if (source === 'view' && mapBounds) {
                search = newSavedSearch({
                    name: `Area near ${await nameArea(mapBounds)}`,
                    filters: initialFilters,
                    drawnBoundsJSON: serializeBounds(mapBounds),
                }, now);
            } else {
                search = newSavedSearch({ name: await generateSearchName(filters), filters, drawnBoundsJSON: null }, now);
            }
            await addSavedSearch(search);
            showToast('Search saved successfully!', 'success');
        } catch {
            showToast('Could not save search. AI might be busy.', 'error');
        } finally {
            setIsSaving(false);
        }
    }, [isAuthenticated, openSignUp, addSavedSearch, filters, drawnBounds, mapBounds, showToast]);

    const handleSaveSearchArea = useCallback(() => handleSaveSearch(true), [handleSaveSearch]);
    const handleSaveSearchFilters = useCallback(() => handleSaveSearch(false), [handleSaveSearch]);

    return { isSaving, handleSaveSearch, handleSaveSearchArea, handleSaveSearchFilters };
}
