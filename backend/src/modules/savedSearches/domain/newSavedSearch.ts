import { CRITERIA_VERSION, readFilters, type SavedFilters } from './savedFilters';
import { readArea, writeArea } from './savedArea';

export interface NewSavedSearch {
  name: string;
  filters: SavedFilters;
  drawnBoundsJSON: string | null;
  criteriaVersion: number;
}

export type NewSavedSearchResult = { ok: true; value: NewSavedSearch } | { ok: false; error: string };

export const MAX_NAME = 120;

/**
 * A search to save, checked. A filter that cannot be used is refused, not left
 * out: without it the alerts would be about more homes than were asked for.
 */
export function readNewSavedSearch(body: unknown): NewSavedSearchResult {
  const { name, filters, drawnBoundsJSON } = (body ?? {}) as Record<string, unknown>;
  if (typeof name !== 'string' || !name.trim() || !filters || typeof filters !== 'object') {
    return { ok: false, error: 'Name and filters are required' };
  }
  const read = readFilters(filters);
  if (read.invalid.length > 0) return { ok: false, error: `Invalid filters: ${read.invalid.join(', ')}` };
  const saved = readArea(drawnBoundsJSON);
  if (saved.ok === false) return { ok: false, error: 'Invalid map area' };
  return {
    ok: true,
    value: { name: name.trim().slice(0, MAX_NAME), filters: read.filters, drawnBoundsJSON: writeArea(saved.area), criteriaVersion: CRITERIA_VERSION },
  };
}
