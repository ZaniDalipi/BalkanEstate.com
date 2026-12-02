import { useEffect, useRef, useState } from 'react';
import type { ArticleCategory } from '../../domain/article';

const SEARCH_DEBOUNCE_MS = 350;

/**
 * Filter state of the blog list: category, country, tag, search (debounced)
 * and page. Any filter change goes back to page 1.
 */
export const useBlogFilters = () => {
  const [category, setCategoryState] = useState<ArticleCategory | undefined>();
  const [country, setCountryState] = useState<string | undefined>();
  const [tag, setTagState] = useState<string | undefined>();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Only ask the API once typing pauses.
  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(debounceRef.current);
  }, [searchQuery]);

  const setCategory = (value: ArticleCategory | undefined) => { setCategoryState(value); setPage(1); };
  const setCountry = (value: string | undefined) => { setCountryState(value); setPage(1); };
  const setTag = (value: string | undefined) => { setTagState(value); setPage(1); };
  const clearSearch = () => { setSearchQuery(''); setPage(1); };
  const clearAll = () => {
    setCategoryState(undefined);
    setCountryState(undefined);
    setTagState(undefined);
    setSearchQuery('');
    setPage(1);
  };

  return {
    category, country, tag, searchQuery, debouncedSearch, page,
    setCategory, setCountry, setTag, setSearchQuery, clearSearch, clearAll, setPage,
    hasActiveFilters: Boolean(category || country || tag || searchQuery),
  };
};
