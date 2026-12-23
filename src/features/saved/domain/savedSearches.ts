import { initialFilters, type SavedSearch } from '@/src/shared/types';

/** A saved search as the API sends it. */
export interface SavedSearchRow {
  id?: string;
  _id?: string;
  name: string;
  filters: SavedSearch['filters'];
  drawnBoundsJSON: string | null;
  createdAt: string | number;
  lastAccessed: string | number;
  seenPropertyIds?: string[];
  alertsEnabled?: boolean;
  alertFrequency?: SavedSearch['alertFrequency'];
}

/** The API row as the app keeps it: times in ms, alerts on and instant unless set. */
export const toSavedSearch = (row: SavedSearchRow): SavedSearch => ({
  id: row.id || row._id || '',
  name: row.name,
  // Filters added since it was saved are at their default.
  filters: { ...initialFilters, ...row.filters },
  drawnBoundsJSON: row.drawnBoundsJSON,
  createdAt: new Date(row.createdAt).getTime(),
  lastAccessed: new Date(row.lastAccessed).getTime(),
  seenPropertyIds: row.seenPropertyIds || [],
  alertsEnabled: row.alertsEnabled ?? true,
  alertFrequency: row.alertFrequency || 'instant',
});

/** The list with this search in front. */
export const withSearch = (searches: readonly SavedSearch[], search: SavedSearch): SavedSearch[] =>
  [search, ...searches];

/** The list with the search of the same id replaced. */
export const replacedSearch = (searches: readonly SavedSearch[], search: SavedSearch): SavedSearch[] =>
  searches.map(s => (s.id === search.id ? search : s));

/** The list without the search with this id. */
export const withoutSearch = (searches: readonly SavedSearch[], id: string): SavedSearch[] =>
  searches.filter(s => s.id !== id);

/** The list with one search opened now: its access time and, when given, the homes seen. */
export const markedSeen = (
  searches: readonly SavedSearch[],
  id: string,
  seenPropertyIds: string[] | undefined,
  now: number,
): SavedSearch[] =>
  searches.map(s => (s.id === id
    ? { ...s, lastAccessed: now, seenPropertyIds: seenPropertyIds || s.seenPropertyIds || [] }
    : s));

export type SearchSort = 'createdAt' | 'name' | 'lastAccessed';

/** Has the basic fields (corrupted entries are left out; bad map bounds just show no area). */
export const isValidSavedSearch = (search: SavedSearch | null | undefined): search is SavedSearch =>
  !!(search && search.id && search.name);

/** The valid searches: by name A–Z, or newest first by last opened / created. */
export const sortedSearches = (searches: readonly SavedSearch[], sortBy: SearchSort): SavedSearch[] =>
  searches.filter(isValidSavedSearch).sort((a, b) => {
    switch (sortBy) {
      case 'name': return (a.name || '').localeCompare(b.name || '');
      case 'lastAccessed': return (b.lastAccessed || 0) - (a.lastAccessed || 0);
      case 'createdAt':
      default: return (b.createdAt || 0) - (a.createdAt || 0);
    }
  });
