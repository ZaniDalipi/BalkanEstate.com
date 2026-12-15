import { useCallback, useState } from 'react';
import type L from 'leaflet';
import type { TFunction } from 'i18next';
import type { Filters, SavedSearch } from '@/types';
import { serializeBounds } from '../../../domain/mapBounds';
import { newSavedSearch } from '../../../domain/savedSearchDraft';

interface ListingSaveSearchInput {
    isAuthenticated: boolean;
    openSignUp: () => void;
    addSavedSearch: (search: SavedSearch) => Promise<unknown>;
    drawnBounds: L.LatLngBounds | null;
    mapBounds: L.LatLngBounds | null;
    /** The page's own rule for "the form holds a search". */
    isFormSearchActive: boolean;
    /** The filters saved with a drawn area or a typed search, and with the map view. */
    filtersFor: (isAreaOnly: boolean) => { search: Filters; view: Filters };
    showToast: (message: string, type: 'success' | 'error') => void;
    t: TFunction;
    /** Shown when a save fails without a reason. */
    failText: string;
    /** How saved searches are named (the AI service; passed in so this module stays light). */
    namer: SearchNamer;
}

export interface SearchNamer {
    fromFilters: (filters: Filters) => Promise<string>;
    fromCoords: (lat: number, lng: number, bounds: L.LatLngBounds) => Promise<string>;
}

const nameArea = (namer: SearchNamer, bounds: L.LatLngBounds) => {
    const centre = bounds.getCenter();
    return namer.fromCoords(centre.lat, centre.lng, bounds);
};

/**
 * "Save search" on the rentals and villas pages, in order of priority:
 * a drawn area (named after where it is), then a typed search (named by the
 * AI), then the map view ("Area near …"). With none of them there is nothing
 * to save. A visitor is asked to sign up first; a second click while saving
 * does nothing.
 */
export function useListingSaveSearch(input: ListingSaveSearchInput) {
    const { isAuthenticated, openSignUp, addSavedSearch, drawnBounds, mapBounds, isFormSearchActive, filtersFor, showToast, t, failText, namer } = input;
    const [isSaving, setIsSaving] = useState(false);

    const handleSaveSearch = useCallback(async (isAreaOnly: boolean = false) => {
        if (!isAuthenticated) {
            openSignUp();
            return;
        }
        if (isSaving) return;
        setIsSaving(true);
        try {
            const now = Date.now();
            const { search, view } = filtersFor(isAreaOnly);
            let saved: SavedSearch;
            if (drawnBounds) {
                saved = newSavedSearch({ name: await nameArea(namer, drawnBounds), filters: search, drawnBoundsJSON: serializeBounds(drawnBounds) }, now);
            } else if (isFormSearchActive) {
                saved = newSavedSearch({ name: await namer.fromFilters(search), filters: search, drawnBoundsJSON: null }, now);
            } else if (mapBounds) {
                const name = await nameArea(namer, mapBounds);
                saved = newSavedSearch({
                    name: t('search:areaNear', { name, defaultValue: `Area near ${name}` }),
                    filters: view,
                    drawnBoundsJSON: serializeBounds(mapBounds),
                }, now);
            } else {
                showToast(t('search:cannotSaveEmptySearch', 'Cannot save an empty search. Please add some criteria or move to an area on the map.'), 'error');
                return;
            }
            await addSavedSearch(saved);
            showToast(t('search:searchSaved', 'Search saved successfully!'), 'success');
        } catch (e: unknown) {
            showToast(e instanceof Error && e.message ? e.message : failText, 'error');
        } finally {
            setIsSaving(false);
        }
    }, [isAuthenticated, openSignUp, isSaving, filtersFor, drawnBounds, isFormSearchActive, mapBounds, addSavedSearch, showToast, t, failText, namer]);

    const handleSaveSearchArea = useCallback(() => handleSaveSearch(true), [handleSaveSearch]);

    return { isSaving, handleSaveSearchArea };
}
