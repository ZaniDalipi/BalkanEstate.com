import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { rememberSearch } from '../../../data/recentSearches';
import type { PlaceSuggestion, Suggestion } from '../../../domain/suggestion';
import type { Coordinates } from '@/shared/geo';

/** What goes in the box when a row is picked: the canonical spelling of it (a listing leaves the text). */
const valueFor = (suggestion: Suggestion, current: string): string =>
  suggestion.type === 'place' ? suggestion.searchValue
    : suggestion.type === 'recent' || suggestion.type === 'query' ? suggestion.text
    : current;

/**
 * The box's behaviour, the way people expect a search box to behave:
 *
 * - Focus or typing opens the list; a click outside or Escape closes it.
 * - ↑/↓ walk the rows across groups, wrapping through the typed text.
 * - Enter takes the highlighted row, or runs the trimmed text.
 * - A picked row's text is remembered as a recent search (not a listing).
 * - A Google Places row has no coordinates: they are looked up now, and a
 *   failed lookup is reported rather than ignored.
 * - A new value or result set drops the highlight.
 */
export function useSearchBoxState({ isOpen, setIsOpen, value, onValueChange, onSelect, onSubmit, suggestions, refreshRecents, resolvePlace }: {
  /** Owned by the box: the engine runs only while the list is open. */
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  value: string;
  onValueChange: (value: string) => void;
  onSelect: (suggestion: Suggestion) => void;
  onSubmit?: (query: string) => void;
  suggestions: Suggestion[];
  refreshRecents: () => void;
  resolvePlace: (suggestion: PlaceSuggestion) => Promise<Coordinates | null>;
}) {
  const { t } = useTranslation(['search']);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selectError, setSelectError] = useState<string | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setActiveIndex(-1);
    setSelectError(null);
  }, [value]);
  useEffect(() => {
    if (activeIndex >= suggestions.length) setActiveIndex(-1);
  }, [suggestions.length, activeIndex]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [setIsOpen]);

  const close = useCallback(() => {
    setIsOpen(false);
    setActiveIndex(-1);
  }, [setIsOpen]);

  const choose = useCallback(async (suggestion: Suggestion) => {
    if (suggestion.type !== 'property') {
      const nextValue = valueFor(suggestion, value);
      onValueChange(nextValue);
      rememberSearch(nextValue);
      refreshRecents();
    }
    close();
    setSelectError(null);

    if (suggestion.type === 'place' && suggestion.placeId && suggestion.lat === undefined) {
      setIsResolving(true);
      const resolved = await resolvePlace(suggestion);
      setIsResolving(false);
      if (!resolved) {
        setSelectError(t('search:suggestions.lookupFailed'));
        return;
      }
      onSelect({ ...suggestion, lat: resolved.lat, lng: resolved.lng });
      return;
    }
    onSelect(suggestion);
  }, [value, onValueChange, onSelect, close, refreshRecents, resolvePlace, t]);

  const submit = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed) return;
    rememberSearch(trimmed);
    refreshRecents();
    close();
    onSubmit?.(trimmed);
  }, [value, onSubmit, close, refreshRecents]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (suggestions.length === 0) return;
      event.preventDefault();
      setIsOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((current) => {
        const next = current + step;
        if (next < -1) return suggestions.length - 1;
        if (next >= suggestions.length) return -1;
        return next;
      });
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const active = activeIndex >= 0 ? suggestions[activeIndex] : undefined;
      if (active) void choose(active);
      else submit();
      return;
    }
    if (event.key === 'Escape') {
      close();
      inputRef.current?.blur();
    }
  };

  const clear = () => {
    onValueChange('');
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  return {
    open: () => setIsOpen(true), activeIndex, setActiveIndex, selectError, isResolving,
    wrapperRef, inputRef, choose, handleKeyDown, clear,
  };
}
