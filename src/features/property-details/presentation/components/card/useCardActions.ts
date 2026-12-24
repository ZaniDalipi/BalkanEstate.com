import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import { openSearch } from '@/src/features/search';
import { comparedIdsNow, isComparisonFull, useCompareActions } from '@/src/features/comparison';
import { openPropertyPage } from './openPropertyPage';
import { useSaveHomeAction } from './useSaveHomeAction';

type ShowToast = (message: string, type: 'success' | 'error') => void;

/**
 * What a card's taps do. The compared ids are read when tapped, not subscribed to, so the
 * handlers stay stable and the memoised card body does not re-render when they change.
 */
export function useCardActions(property: Property, showToast?: ShowToast) {
  const { t } = useTranslation();
  const compare = useCompareActions();

  const onCardClick = useCallback((e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    openPropertyPage(property);
  }, [property]);

  const onFavoriteClick = useSaveHomeAction(property, () =>
    showToast?.(t('property:ui.propertyCard.failedToSavePropertyPlease', 'Failed to save property. Please try again.'), 'error'));

  const onCompareClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    const list = comparedIdsNow();
    if (list.includes(property.id)) {
      compare.remove(property.id);
    } else if (!isComparisonFull(list)) {
      compare.add(property.id);
    } else {
      showToast?.(t('property:ui.propertyCard.youCanCompareAMaximum', 'You can compare a maximum of 5 properties.'), 'error');
    }
  }, [compare, property.id, showToast, t]);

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
