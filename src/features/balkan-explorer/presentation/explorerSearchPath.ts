import { paths } from '@/src/app/router/paths';
import { explorerSearchQuery } from '../domain/explorerSearch';
import type { ExplorerFilters } from '../domain/explorerTypes';

/**
 * The results page for the explorer's controls (see `explorerSearchQuery`).
 * Because it is only a URL, a refresh, a bookmark or a shared link gives the
 * same search.
 */
export function explorerSearchPath(filters: ExplorerFilters): string {
  const { page, query } = explorerSearchQuery(filters);
  return page === 'rentals' ? paths.rentals(query) : paths.search(query);
}
