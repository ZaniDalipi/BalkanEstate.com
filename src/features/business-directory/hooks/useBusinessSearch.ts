import { useCallback } from 'react';
import { createParser, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';

const MAX_PAGE = 100_000;
const parsePage = createParser({
  parse: (raw) => (/^[1-9]\d*$/.test(raw) && Number(raw) <= MAX_PAGE ? Number(raw) : null),
  serialize: String,
});

const PARSERS = {
  q: parseAsString.withDefault(''),
  /** '' (all), a built-in key, or `custom:<name>` (a name owners gave "other"). */
  category: parseAsString.withDefault(''),
  page: parsePage.withDefault(1),
  view: parseAsStringLiteral(['grid', 'map']).withDefault('grid'),
};

export interface BusinessSearch {
  q: string;
  category: string;
  page: number;
  view: 'grid' | 'map';
}

/**
 * The business directory's search, held by the link (the tab is its path).
 * A new search or category starts again at the first page, in the same step.
 */
export function useBusinessSearch() {
  const [search, setSearch] = useQueryStates(PARSERS);
  const update = useCallback(
    (change: { [K in keyof BusinessSearch]?: BusinessSearch[K] | null }, history: 'push' | 'replace' = 'push') => {
      const narrows = 'q' in change || 'category' in change;
      void setSearch(narrows ? { page: null, ...change } : change, { history });
    },
    [setSearch],
  );
  return { search: search as BusinessSearch, update };
}
