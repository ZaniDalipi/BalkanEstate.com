import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

/** What a bubble says to a screen reader. */
export function useClusterLabel(): (count: number) => string {
  const { t } = useTranslation(['search']);
  return useCallback(
    (count) => t('search:map.cluster.zoomIn', {
      count,
      defaultValue: '{{count}} properties here — activate to zoom in and see them all',
    }),
    [t],
  );
}
