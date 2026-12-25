import { useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import type { SavedSearch } from '@/types';

/** `missing`: the link names a search this account does not have (deleted, or another account's). */
export type LinkedSearchStatus = 'none' | 'loading' | 'found' | 'missing';

export function linkedSearchStatus(searchId: string | undefined, searches: readonly SavedSearch[], isLoading: boolean): LinkedSearchStatus {
  if (!searchId) return 'none';
  if (searches.some((search) => search.id === searchId)) return 'found';
  return isLoading ? 'loading' : 'missing';
}

/** The search a link (an alert email's) opens: `/saved-searches/:searchId`. */
export function useLinkedSavedSearch(searches: readonly SavedSearch[], isLoading: boolean) {
  const { searchId } = useParams();
  return { linkedId: searchId, status: linkedSearchStatus(searchId, searches, isLoading) };
}

/** Brings an element into view once, when it first shows. Waits a frame: the page scrolls to its top as it opens. */
export function useScrollToOnce<T extends HTMLElement>(isWanted: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!isWanted) return undefined;
    const frame = requestAnimationFrame(() => ref.current?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(frame);
  }, [isWanted]);
  return ref;
}
