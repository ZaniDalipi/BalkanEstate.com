import { initialFilters, type SavedSearch } from '@/src/shared/types';

/** The example offered when there are no saved searches: Belgrade under 400,000. Saved on the server like any other. */
export const exampleSearch = (name: string, now: number): SavedSearch => ({
  id: 'ss-example',
  name,
  filters: { ...initialFilters, query: 'Belgrade', maxPrice: 400000 },
  drawnBoundsJSON: null,
  createdAt: now,
  lastAccessed: now,
  seenPropertyIds: [],
});
