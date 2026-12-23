import { useEffect } from 'react';
import type { DirectoryTab } from '../components/directory/DirectoryTabs';
import { categoryFilters } from '../../domain/categoryChoices';
import type { BusinessSearch } from './useBusinessSearch';
import { useBusinessListings, useMyBusinessListings } from './useBusinessListings';
import { useMinimumLoading } from './useMinimumLoading';

const LISTING_TYPE = { all: undefined, mine: undefined, businesses: 'business', individuals: 'individual' } as const;

/** What a tab lists for a search: one's own listings, or a page of everybody's. */
export function useBusinessDirectory(tab: DirectoryTab, search: BusinessSearch, signedIn: boolean, goToPage: (page: number) => void) {
  const mine = tab === 'mine';
  const everyone = useBusinessListings({
    search: search.q.trim() || undefined,
    ...categoryFilters(search.category),
    listingType: LISTING_TYPE[tab],
    page: search.page,
    limit: 20,
  });
  const own = useMyBusinessListings(signedIn);
  const answered = !everyone.isLoading && !everyone.isSwitching && !everyone.error;

  // A link to a page the list no longer has shows its last one.
  const lastPage = Math.max(1, everyone.totalPages);
  const past = !mine && answered && search.page > lastPage;
  useEffect(() => {
    if (past) goToPage(lastPage);
  }, [past, lastPage, goToPage]);

  // Every switch shows the loading cards: while the new results load (the old
  // ones are only placeholder data), and for a moment even when cached.
  const resultsKey = `${tab}|${search.category}|${search.q}|${search.page}`;
  const loading = useMinimumLoading(resultsKey, mine ? own.isLoading : everyone.isLoading || everyone.isSwitching || past);
  const shown = mine ? own : everyone;

  return {
    listings: shown.listings,
    total: mine ? own.listings.length : everyone.total,
    counts: mine ? undefined : everyone.counts,
    totalPages: mine ? 1 : everyone.totalPages,
    loading,
    resultsKey,
    failed: Boolean(shown.error),
    retry: () => void shown.refetch(),
  };
}
