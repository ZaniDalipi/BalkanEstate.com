import { useMemo } from 'react';
import type { Property } from '@/types';
import { useRefreshing } from '@/src/shared/hooks/useRefreshing';
import { countFilters, filterListings, filterOptions, sortListings } from '../../domain/portfolioFilters';
import { portfolioView } from '../../domain/portfolioView';
import { usePortfolioParams } from './usePortfolioParams';
import { useSearchablePortfolio } from './useSearchablePortfolio';

/** The listings searched, filtered, sorted and cut into pages, as the link asks. */
export function usePortfolio(listings: readonly Property[], perPage: number) {
  const { params, change, goTo } = usePortfolioParams();
  const searched = useSearchablePortfolio(listings, params.q);
  const options = useMemo(() => filterOptions(listings), [listings]);
  const found = useMemo(() => sortListings(filterListings(searched, params), params.sort), [searched, params]);
  const view = useMemo(() => portfolioView(listings, found, params, perPage), [listings, found, params, perPage]);
  // What decides the listings on screen; the tab and page as shown, not as a hand-edited link has them.
  const refreshing = useRefreshing(JSON.stringify({ ...params, status: view.status, type: view.type, page: view.page }));

  return { params, change, goTo, options, view, refreshing, filtering: countFilters(params) > 0 };
}
