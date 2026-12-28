import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type L from 'leaflet';
import { useAppContext } from '@/context/AppContext';
import { generateSearchName, generateSearchNameFromCoords } from '@/services/geminiService';
import { initialFilters, type Filters, type SavedSearch } from '@/types';
import { searchedText } from '../../domain/databaseSearch';
import { savedSearchLimitFrom } from '../../domain/savedSearchLimit';
import { changedFilters } from '../../domain/searchHistory';
import { serializeBounds } from '../mapBounds';

interface Options {
    /** The search in the URL. Text only shown in the box is not part of it. */
    criteria: Filters;
    mapBounds: L.LatLngBounds | null;
    drawnBounds: L.LatLngBounds | null;
    /** What the page searches for when nothing is chosen. */
    defaults?: Filters;
    showToast: (message: string, type: 'success' | 'error') => void;
}

type Described = Pick<SavedSearch, 'name' | 'filters' | 'drawnBoundsJSON'>;

const nameArea = (bounds: L.LatLngBounds) => {
    const { lat, lng } = bounds.getCenter();
    return generateSearchNameFromCoords(lat, lng, bounds);
};

/** Saves the search on the page: its filters with the drawn area, or the map view when neither is set. */
export function useSaveSearch({ criteria, mapBounds, drawnBounds, defaults = initialFilters, showToast }: Options) {
    const { t } = useTranslation(['search']);
    const { state: { isAuthenticated }, dispatch, addSavedSearch } = useAppContext();
    const [isSaving, setIsSaving] = useState(false);

    const describe = useCallback(async (): Promise<Described | null> => {
        const filters = { ...criteria, query: searchedText(criteria.query) };
        if (drawnBounds) return { name: await nameArea(drawnBounds), filters, drawnBoundsJSON: serializeBounds(drawnBounds) };
        // The order of the list is no search of its own.
        const isFiltered = changedFilters({ ...defaults, sortBy: filters.sortBy }, filters, defaults) !== '';
        if (isFiltered) return { name: await generateSearchName(filters), filters, drawnBoundsJSON: null };
        if (mapBounds) return { name: `Area near ${await nameArea(mapBounds)}`, filters, drawnBoundsJSON: serializeBounds(mapBounds) };
        return null;
    }, [criteria, mapBounds, drawnBounds, defaults]);

    const handleSaveSearch = useCallback(async () => {
        if (!isAuthenticated) {
            dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } });
            return;
        }
        setIsSaving(true);
        try {
            const described = await describe();
            if (!described) {
                showToast(t('search:cannotSaveEmptySearch', 'Cannot save an empty search. Please add some criteria or move to an area on the map.'), 'error');
                return;
            }
            const now = Date.now();
            await addSavedSearch({ ...described, id: `ss-${now}`, createdAt: now, lastAccessed: now, seenPropertyIds: [] });
            showToast(t('search:searchSaved', 'Search saved successfully!'), 'success');
        } catch (error: unknown) {
            const reached = savedSearchLimitFrom(error);
            const message = !reached
                ? t('search:couldNotSaveSearch', 'Could not save search. AI might be busy.')
                : reached.proHelps
                    ? t('search:savedSearchLimit.getPro', { defaultValue: 'You can save {{limit}} searches on your plan. Delete one, or get Pro to save more.', limit: reached.limit })
                    : t('search:savedSearchLimit.deleteOne', { defaultValue: 'You can save {{limit}} searches. Delete one to save a new one.', limit: reached.limit });
            showToast(message, 'error');
        } finally {
            setIsSaving(false);
        }
    }, [isAuthenticated, dispatch, addSavedSearch, describe, showToast, t]);

    return { isSaving, handleSaveSearch };
}
