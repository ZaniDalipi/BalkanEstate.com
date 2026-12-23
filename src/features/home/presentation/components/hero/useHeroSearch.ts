import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useUniversalSearch, rememberSearch, type Suggestion } from '@/src/features/search';

type Focus = { lat: number; lng: number; zoom?: number } | null;

/**
 * How close the map sits on a place picked from the hero: a business or a
 * building, which is what most picks from here are. A city or a country
 * carries its own wider zoom and uses that instead.
 */
const PICKED_PLACE_ZOOM = 16;

interface Options {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearch: (query?: string, focus?: Focus) => void;
}

/**
 * The hero box's state: the same suggestion engine as the search page's,
 * open while focused and not dismissed (Escape, a click outside, a pick, a
 * search); a fresh keystroke opens it again.
 */
export function useHeroSearch({ searchQuery, onSearchChange, onSearch }: Options) {
  const [isFocused, setIsFocused] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { groups, suggestions, isSearching, resolvePlace } = useUniversalSearch({
    query: searchQuery,
    enabled: isFocused && !isDismissed,
  });

  useEffect(() => { setIsDismissed(false); }, [searchQuery]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setIsDismissed(true);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  /**
   * Every row leads to the search page, for the text the row stands for (a
   * place row carries its canonical spelling, "Bečići, Budva"). A picked
   * place also carries its position: the places people pick here are often
   * ones only Google knows, which the search page could not find again by
   * name, so the map would stay where it was.
   */
  const pickSuggestion = useCallback(async (suggestion: Suggestion) => {
    const value =
      suggestion.type === 'place'
        ? suggestion.searchValue
        : suggestion.type === 'property'
          ? [suggestion.property.city, suggestion.property.country].filter(Boolean).join(', ')
          : suggestion.title;
    onSearchChange(value);
    rememberSearch(value);
    setIsDismissed(true);
    if (suggestion.type !== 'place') {
      onSearch(value, null);
      return;
    }
    const target = await resolvePlace(suggestion);
    onSearch(value, target ? { ...target, zoom: suggestion.zoom ?? PICKED_PLACE_ZOOM } : null);
  }, [onSearchChange, onSearch, resolvePlace]);

  const submit = useCallback(() => {
    setIsDismissed(true);
    if (searchQuery.trim()) rememberSearch(searchQuery.trim());
    onSearch();
  }, [onSearch, searchQuery]);

  const onKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
    if (e.key === 'Escape') setIsDismissed(true);
  }, [submit]);

  const clear = useCallback(() => {
    onSearchChange('');
    setIsDismissed(false);
  }, [onSearchChange]);

  return {
    wrapperRef, groups, isSearching, isFocused,
    showSuggestions: suggestions.length > 0 && isFocused && !isDismissed,
    onFocus: () => setIsFocused(true),
    // Late enough for a suggestion's mousedown to land first.
    onBlur: () => setTimeout(() => setIsFocused(false), 200),
    pickSuggestion, submit, onKeyDown, clear,
  };
}
