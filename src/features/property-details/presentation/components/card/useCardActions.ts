import { useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { useAppContext } from '@/context/AppContext';
import { useToggleSavedHome } from '@/src/features/saved';
import { generatePropertySlug } from '@/utils/slug';
import { BALKAN_COUNTRIES } from '@/constants/countries';
import { shouldOpenInNewTab } from '@/shared/utils/pwa';
import { navigate, localizePath } from '@/src/app/router/navigation';
import { rememberOpenedProperty } from '@/src/features/map';
import { paths } from '@/src/app/router/paths';

/** The most listings the comparison holds. */
const MAX_COMPARED = 5;

type ShowToast = (message: string, type: 'success' | 'error') => void;

/**
 * What a card's taps do. The latest app state and callbacks are read through refs, so the
 * handlers stay stable and the memoised card body does not re-render when they change.
 */
export function useCardActions(property: Property, showToast?: ShowToast) {
  const { t } = useTranslation();
  const { state, dispatch, updateSearchPageState } = useAppContext();
  const toggleSavedHome = useToggleSavedHome();
  const latest = useRef({ state, toggleSavedHome, updateSearchPageState });
  latest.current = { state, toggleSavedHome, updateSearchPageState };

  const onCardClick = useCallback((e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    const path = paths.property(generatePropertySlug(property));
    if (shouldOpenInNewTab()) {
      window.open(localizePath(path), '_blank', 'noopener,noreferrer');
    } else {
      // The card's copy lets the detail page render at once; it refreshes itself.
      rememberOpenedProperty(property.id);
      navigate(path, { state: { property } });
    }
  }, [property]);

  const onFavoriteClick = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    const { state: now } = latest.current;
    if (!now.isAuthenticated && !now.user) {
      dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } });
      return;
    }
    try {
      await latest.current.toggleSavedHome(property);
    } catch {
      showToast?.(t('property:ui.propertyCard.failedToSavePropertyPlease', 'Failed to save property. Please try again.'), 'error');
    }
  }, [dispatch, property, showToast, t]);

  const onCompareClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const list = latest.current.state.comparisonList;
    if (list.includes(property.id)) {
      dispatch({ type: 'REMOVE_FROM_COMPARISON', payload: property.id });
    } else if (list.length < MAX_COMPARED) {
      dispatch({ type: 'ADD_TO_COMPARISON', payload: property.id });
    } else {
      showToast?.(t('property:ui.propertyCard.youCanCompareAMaximum', 'You can compare a maximum of 5 properties.'), 'error');
    }
  }, [dispatch, property.id, showToast, t]);

  const onLocationClick = useCallback((e: React.MouseEvent, type: 'city' | 'country') => {
    e.stopPropagation();
    const country = Object.keys(BALKAN_COUNTRIES).find(
      key => BALKAN_COUNTRIES[key].name.toLowerCase() === property.country.toLowerCase(),
    ) || '';
    const query = type === 'city' ? property.city : '';
    const filters = { ...latest.current.state.searchPageState.filters, query, country };
    latest.current.updateSearchPageState({ filters, activeFilters: filters });
    navigate(type === 'city' ? paths.search({ city: property.city, country }) : paths.search({ country }), { direction: 'back' });
  }, [property.city, property.country]);

  const onContextMenu = useCallback((e: React.MouseEvent) => e.stopPropagation(), []);

  return useMemo(
    () => ({ onCardClick, onFavoriteClick, onCompareClick, onLocationClick, onContextMenu }),
    [onCardClick, onFavoriteClick, onCompareClick, onLocationClick, onContextMenu],
  );
}
