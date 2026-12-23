/** What the agency directory can be asked. The link holds it; the database answers it. */

export const AGENCY_SHOWS = ['all', 'featured', 'mine'] as const;
export const AGENCY_SORTS = ['properties', 'agents', 'years', 'name'] as const;

export interface AgencySearch {
  q: string;
  show: (typeof AGENCY_SHOWS)[number];
  sort: (typeof AGENCY_SORTS)[number];
}

/** Null puts a value back to its default. */
export type AgencySearchChange = { [K in keyof AgencySearch]?: AgencySearch[K] | null };

/** The request for one page of agencies. */
export function agencyRequest(search: AgencySearch, page: number, limit: number): URLSearchParams {
  const params = new URLSearchParams({ sort: search.sort, page: String(page), limit: String(limit) });
  const text = search.q.trim();
  if (text) params.set('search', text);
  if (search.show === 'featured') params.set('featured', 'true');
  return params;
}
