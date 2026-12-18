import { useCallback, useMemo, useState } from 'react';
import { EXPLORER_COUNTRIES, findExplorerCountry } from '../../domain/explorerCountries';
import { explorerSearchPath } from '../../domain/explorerSearch';
import { FULL_VIEW, WIDE_ASPECT, WIDE_VIEW, boundsToRect, focusView } from '../../domain/mapProjection';
import { useMediaQuery } from '@/src/hooks/useMediaQuery';
import type { ExplorerFilters } from '../../domain/explorerTypes';
import { useCountryStatistics } from './useCountryStatistics';
import { useExplorerAnalytics } from './useExplorerAnalytics';
import { useExplorerFilters } from './useExplorerFilters';

export interface ExplorerNavigateOptions {
  /** On phones the search page opens on its map instead of its list. */
  mapFirst?: boolean;
  /** The choices behind the path, so the caller can reset any stale search state to match. */
  filters: ExplorerFilters;
}

/**
 * Everything the section shows and does: selection and filters, live
 * numbers, the map's view, hover, analytics and the hand-off to the search
 * page. Components get a ready view model and stay pure rendering.
 */
export function useBalkanExplorer(inView: boolean, onNavigate: (path: string, options: ExplorerNavigateOptions) => void) {
  const f = useExplorerFilters();
  const { stats, retry } = useCountryStatistics();
  const analytics = useExplorerAnalytics(inView);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const selected = findExplorerCountry(f.filters.countryKey);
  const wide = useMediaQuery('(min-width: 1024px)');
  const view = useMemo(
    () => (selected ? focusView(boundsToRect(selected.bounds), wide ? { aspect: WIDE_ASPECT } : {}) : wide ? WIDE_VIEW : FULL_VIEW),
    [selected, wide],
  );

  const selectCountry = useCallback((key: string | null) => {
    f.selectCountry(key);
    if (key) analytics.countrySelected(key);
  }, [f, analytics]);

  const selectCity = useCallback((city: string) => {
    f.setCity(city);
    if (city && f.filters.countryKey) analytics.citySelected(f.filters.countryKey, city);
  }, [f, analytics]);

  const submit = useCallback(() => {
    analytics.searchSubmitted(f.filters);
    onNavigate(explorerSearchPath(f.filters), { filters: f.filters });
  }, [analytics, f.filters, onNavigate]);

  const exploreProperties = useCallback(() => {
    if (!selected) return;
    analytics.propertiesExplored(selected.key, f.filters.deal);
    onNavigate(explorerSearchPath(f.filters), { filters: f.filters });
  }, [analytics, f.filters, onNavigate, selected]);

  const exploreOnMap = useCallback(() => {
    if (!selected) return;
    analytics.mapOpened(selected.key);
    onNavigate(explorerSearchPath(f.filters), { mapFirst: true, filters: f.filters });
  }, [analytics, f.filters, onNavigate, selected]);

  return {
    countries: EXPLORER_COUNTRIES,
    filters: f.filters,
    selected,
    hoveredKey,
    setHoveredKey,
    view,
    stats,
    retryStats: retry,
    selectCountry,
    selectCity,
    setDeal: f.setDeal,
    setPropertyType: f.setPropertyType,
    reset: f.reset,
    submit,
    exploreProperties,
    exploreOnMap,
  };
}

export type BalkanExplorer = ReturnType<typeof useBalkanExplorer>;
