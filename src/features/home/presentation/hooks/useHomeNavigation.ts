import { useCallback } from 'react';
import { useAppContext } from '@/src/app/providers/AppContext';
import type { Property } from '@/src/shared/types';
import type { SearchPageState } from '@/src/shared/types/app.types';
import { isPropertyTypeFilter } from '@/src/shared/types/property.types';
import { generatePropertySlug } from '@/src/shared/utils/slug';
import { shouldOpenInNewTab } from '@/shared/utils/pwa';
import { paths } from '@/src/app/router/paths';
import { navigate, localizePath } from '@/src/app/router/navigation';
import { openSearch } from '@/src/features/search';
import type { ExplorerNavigateOptions } from '@/src/features/balkan-explorer';

type Focus = { lat: number; lng: number; zoom?: number } | null;

/** Where the home page's searches, tiles and cards send the visitor. */
export function useHomeNavigation(searchText: () => string) {
  const { dispatch } = useAppContext();

  const setSearchView = useCallback((payload: Partial<SearchPageState>) => {
    dispatch({ type: 'UPDATE_SEARCH_PAGE_STATE', payload });
  }, [dispatch]);

  /**
   * Open the search page for what was typed or picked. `focus` is the
   * position of a picked suggestion: the search page cannot always find a
   * business or building again from its name, so the map flies there
   * directly. A plain text search clears it, so the map doesn't fly to the
   * last pick.
   */
  const onSearch = useCallback((text?: string, focus?: Focus) => {
    const query = (text ?? searchText()).trim();
    setSearchView({
      mobileView: 'map',
      focusMapOnProperty: focus ? { lat: focus.lat, lng: focus.lng, zoom: focus.zoom, address: query } : null,
    });
    openSearch({ query }, { direction: 'forward' });
  }, [setSearchView, searchText]);

  /** Open the results the explorer built. The URL carries the whole search. */
  const onExplorerNavigate = useCallback((path: string, { mapFirst }: ExplorerNavigateOptions) => {
    setSearchView({ mobileView: mapFirst ? 'map' : 'list', focusMapOnProperty: null });
    navigate(path, { direction: 'forward' });
  }, [setSearchView]);

  const onNavigate = useCallback((path: string) => {
    navigate(path, { direction: 'forward' });
  }, []);

  const onPropertyClick = useCallback((property: Property) => {
    const path = paths.property(generatePropertySlug(property));
    if (shouldOpenInNewTab()) window.open(localizePath(path), '_blank', 'noopener,noreferrer');
    else navigate(path, { state: { property }, direction: 'up' });
  }, []);

  /** Search: this week's open houses, soonest first. */
  const onSeeUpcomingEvents = useCallback(() => {
    openSearch({ openHouseThisWeek: true, sortBy: 'events_soonest' }, { direction: 'forward' });
  }, []);

  const onSeeUpcomingAuctions = useCallback(() => {
    openSearch({
      hasOpenHouse: null, openHouseWeekend: null, openHouseThisWeek: null,
      hasAuction: true, auctionWithinDays: null, sortBy: 'events_soonest',
    }, { direction: 'forward' });
  }, []);

  const onCategoryClick = useCallback((propertyType: string, listingType?: string) => {
    if (listingType === 'rent') {
      navigate(paths.rentals(), { direction: 'forward' });
      return;
    }
    openSearch(isPropertyTypeFilter(propertyType) && propertyType !== 'any' ? { propertyType } : {}, { direction: 'forward' });
  }, []);

  const openSignup = useCallback(() => {
    dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } });
  }, [dispatch]);

  return {
    onSearch, onExplorerNavigate, onNavigate, onPropertyClick,
    onSeeUpcomingEvents, onSeeUpcomingAuctions, onCategoryClick, openSignup,
  };
}
