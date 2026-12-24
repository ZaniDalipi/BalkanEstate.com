import { create } from 'zustand';
import type { SearchPageState } from '@/src/shared/types/app.types';
import { initialSearchPageState } from '../../domain/searchPageDefaults';

/**
 * The search page's view state (map or list on phones, the map's area, the AI
 * chat, the filter sheet, a place to fly to). Other pages set it before they
 * open the search page. In memory for the visit, as before.
 */
const useSearchPageStore = create<SearchPageState>()(() => initialSearchPageState);

/** Merges a change into the search page's view state. A plain, stable function. */
export const updateSearchPageState = (change: Partial<SearchPageState>): void =>
  useSearchPageStore.setState(change);

/** The search page's view state. */
export const useSearchPageState = (): SearchPageState => useSearchPageStore();

/** The state now, outside React. */
export const searchPageStateNow = (): SearchPageState => useSearchPageStore.getState();

/** Back to the defaults (tests, sign-out flows). */
export const resetSearchPageState = (): void => useSearchPageStore.setState(initialSearchPageState, true);
