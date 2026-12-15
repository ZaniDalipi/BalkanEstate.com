import { useEffect, useMemo, useRef, useState } from 'react';
import { directoryFilters, type DirectoryTab } from '../../domain/directoryFilters';
import { useBusinessListings, useMyBusinessListings } from './index';
import { useMinimumLoading } from './useMinimumLoading';

/**
 * The directory's list: the tab (following the URL), category, search and
 * page, and the listings they find. "Mine" lists the owner's own. Every
 * change shows the loading cards, for a moment even when cached.
 */
export function useDirectoryResults(urlTab: DirectoryTab, followUrl: boolean, signedIn: boolean) {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  // '' (all), a built-in key, or `custom:<name>` (a name owners gave "other").
  const [category, setCategory] = useState('');
  const [tab, setTab] = useState<DirectoryTab>(urlTab);
  const [page, setPage] = useState(1);
  const tabRef = useRef(tab);
  tabRef.current = tab;

  // Follow the URL's tab (back/forward, links). A listing's URL names no tab,
  // so opening one leaves the list's tab as it was.
  useEffect(() => {
    if (!followUrl) return;
    if (urlTab !== tabRef.current) {
      setTab(urlTab);
      setPage(1);
    }
  }, [urlTab, followUrl]);

  const filters = useMemo(() => directoryFilters(tab, category, search, page), [tab, category, search, page]);
  const all = useBusinessListings(filters);
  const mine = useMyBusinessListings(signedIn);

  const isMine = tab === 'mine';
  const listings = isMine ? mine.listings : all.listings;
  const resultsKey = `${tab}|${category}|${search}|${page}`;
  const resultsLoading = useMinimumLoading(
    resultsKey,
    (isMine ? mine.isLoading : all.isLoading) || (!isMine && all.isSwitching),
  );

  return {
    searchInput, setSearchInput, search, setSearch, category, setCategory, tab, setTab, page, setPage,
    listings, total: all.total, totalPages: all.totalPages, isLoading: all.isLoading,
    myCount: mine.listings.length, resultsKey, resultsLoading,
  };
}

export type DirectoryResults = ReturnType<typeof useDirectoryResults>;
