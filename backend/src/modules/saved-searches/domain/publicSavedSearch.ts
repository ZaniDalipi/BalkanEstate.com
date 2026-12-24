import { readFilters } from './savedFilters';
import { readArea, writeArea } from './savedArea';

interface Stored {
  filters?: unknown;
  drawnBoundsJSON?: unknown;
}

/** A stored search as clients get it: read by today's rules, whatever version saved it. */
export function publicSavedSearch<T extends Stored>(stored: T) {
  const saved = readArea(stored.drawnBoundsJSON);
  return { ...stored, filters: readFilters(stored.filters).filters, drawnBoundsJSON: saved.ok ? writeArea(saved.area) : null };
}
