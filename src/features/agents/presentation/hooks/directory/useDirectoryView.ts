import { useMemo, useState } from 'react';
import { BALKAN_COUNTRIES } from '@/constants/countries';
import {
  directoryAgents, EMPTY_FILTERS, PAGE_STEP, type DirectoryAgent, type DirectoryFilters, type SearchTab, type SortOption,
} from '../../../domain/agentDirectory';

/** What the directory shows of its agents: the search, filters, order and how many are visible. */
export function useDirectoryView<A extends DirectoryAgent>(agents: A[]) {
  const [searchQuery, setSearchQueryState] = useState('');
  const [searchTab, setSearchTabState] = useState<SearchTab>('all');
  const [sortBy, setSortBy] = useState<SortOption>('rating');
  const [filters, setFilters] = useState<DirectoryFilters>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);

  // A new search starts again from the first agents.
  const setSearchQuery = (query: string) => { setSearchQueryState(query); setVisibleCount(PAGE_STEP); };
  const setSearchTab = (tab: SearchTab) => { setSearchTabState(tab); setVisibleCount(PAGE_STEP); };

  const filteredAgents = useMemo(
    () => directoryAgents(agents, { query: searchQuery, tab: searchTab, countries: BALKAN_COUNTRIES }, filters, sortBy),
    [agents, searchQuery, searchTab, filters, sortBy],
  );

  return {
    searchQuery, setSearchQuery, searchTab, setSearchTab,
    sortBy, setSortBy, filters, setFilters, showFilters, setShowFilters,
    filteredAgents, visibleCount, showMore: () => setVisibleCount(prev => prev + PAGE_STEP),
  };
}
