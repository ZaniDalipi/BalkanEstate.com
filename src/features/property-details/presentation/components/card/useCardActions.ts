import { useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import { openSearch } from '@/src/features/search';
import { openPropertyPage } from './openPropertyPage';
import { useSaveHomeAction } from './useSaveHomeAction';

/** The most listings the comparison holds. */
const MAX_COMPARED = 5;

type ShowToast = (message: string, type: 'success' | 'error') => void;

/**
 * What a card's taps do. The latest app state and callbacks are read through refs, so the
 * handlers stay stable and the memoised card body does not re-render when they change.
 */
export function useCardActions(property: Property, showToast?: ShowToast) {
  const { t } = useTranslation();
  const { state, dispatch } = useAppContext();
  const latest = useRef({ state });
  latest.current = { state };

  const onCardClick = useCallback((e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    openPropertyPage(property);
  }, [property]);

  const onFavoriteClick = useSaveHomeAction(property, () =>
    showToast?.(t('property:ui.propertyCard.failedToSavePropertyPlease', 'Failed to save property. Please try again.'), 'error'));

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
    ) ?? 'any';
    openSearch({ query: type === 'city' ? property.city : '', country }, { direction: 'back' });
  }, [property.city, property.country]);

  const onContextMenu = useCallback((e: React.MouseEvent) => e.stopPropagation(), []);

  return useMemo(
    () => ({ onCardClick, onFavoriteClick, onCompareClick, onLocationClick, onContextMenu }),
    [onCardClick, onFavoriteClick, onCompareClick, onLocationClick, onContextMenu],
  );
}
