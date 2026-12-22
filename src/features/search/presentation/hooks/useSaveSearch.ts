import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type L from 'leaflet';
import { useAppContext } from '@/context/AppContext';
import { generateSearchName, generateSearchNameFromCoords } from '@/services/geminiService';
import { initialFilters, type Filters, type SavedSearch } from '@/types';
import { serializeBounds } from '../mapBounds';

interface Options {
    filters: Filters;
    mapBounds: L.LatLngBounds | null;
    drawnBounds: L.LatLngBounds | null;
    /** What an area saved on its own searches for. */
    defaults?: Filters;
    showToast: (message: string, type: 'success' | 'error') => void;
}

type Described = Pick<SavedSearch, 'name' | 'filters' | 'drawnBoundsJSON'>;

const hasFormFilters = (f: Filters, defaults: Filters): boolean =>
    f.query.trim() !== '' || f.sellerType !== 'any' || f.propertyType !== defaults.propertyType
    || [f.minPrice, f.maxPrice, f.beds, f.baths, f.livingRooms, f.minSqft, f.maxSqft].some((value) => value !== null);

const nameArea = (bounds: L.LatLngBounds) => {
    const { lat, lng } = bounds.getCenter();
    return generateSearchNameFromCoords(lat, lng, bounds);
};

/** Saves the drawn area, else the filters, else the map view, whichever the visitor has set. */
export function useSaveSearch({ filters, mapBounds, drawnBounds, defaults = initialFilters, showToast }: Options) {
    const { t } = useTranslation(['search']);
    const { state: { isAuthenticated }, dispatch, addSavedSearch } = useAppContext();
    const [isSaving, setIsSaving] = useState(false);

    const describe = useCallback(async (isAreaOnly: boolean): Promise<Described | null> => {
        if (drawnBounds) {
            return { name: await nameArea(drawnBounds), filters: isAreaOnly ? defaults : filters, drawnBoundsJSON: serializeBounds(drawnBounds) };
        }
        if (hasFormFilters(filters, defaults)) return { name: await generateSearchName(filters), filters, drawnBoundsJSON: null };
        if (mapBounds) {
            return { name: `Area near ${await nameArea(mapBounds)}`, filters: defaults, drawnBoundsJSON: serializeBounds(mapBounds) };
        }
        return null;
    }, [filters, mapBounds, drawnBounds, defaults]);

    const handleSaveSearch = useCallback(async (isAreaOnly = false) => {
        if (!isAuthenticated) {
            dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } });
            return;
        }
        setIsSaving(true);
        try {
            const described = await describe(isAreaOnly);
            if (!described) {
                showToast(t('search:cannotSaveEmptySearch', 'Cannot save an empty search. Please add some criteria or move to an area on the map.'), 'error');
                return;
            }
            const now = Date.now();
            await addSavedSearch({ ...described, id: `ss-${now}`, createdAt: now, lastAccessed: now, seenPropertyIds: [] });
            showToast(t('search:searchSaved', 'Search saved successfully!'), 'success');
        } catch {
            showToast(t('search:couldNotSaveSearch', 'Could not save search. AI might be busy.'), 'error');
        } finally {
            setIsSaving(false);
        }
    }, [isAuthenticated, dispatch, addSavedSearch, describe, showToast, t]);

    const handleSaveSearchArea = useCallback(() => handleSaveSearch(true), [handleSaveSearch]);
    const handleSaveSearchFilters = useCallback(() => handleSaveSearch(false), [handleSaveSearch]);
    return { isSaving, handleSaveSearch, handleSaveSearchArea, handleSaveSearchFilters };
}
