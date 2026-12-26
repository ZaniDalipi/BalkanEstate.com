/** What the agency directory can be asked. The link holds it; the database answers it. */

export const AGENCY_SHOWS = ['all', 'featured', 'mine'] as const;
export const AGENCY_SORTS = ['properties', 'agents', 'years', 'name'] as const;

export interface AgencySearch {
  q: string;
  show: (typeof AGENCY_SHOWS)[number];
  sort: (typeof AGENCY_SORTS)[number];
  /** Only agencies based here: ISO code or name, and the city's name. */
  country: string;
  city: string;
}

/** Null puts a value back to its default. */
export type AgencySearchChange = { [K in keyof AgencySearch]?: AgencySearch[K] | null };

/** Something the visitor chose narrows the list. */
export const isNarrowed = (search: AgencySearch): boolean => Boolean(search.q || search.country || search.city);

/** Every agency again; the order stays. */
export const ALL_AGENCIES: AgencySearchChange = { q: null, country: null, city: null, show: null };

/** The request for one page of agencies. */
export function agencyRequest(search: AgencySearch, page: number, limit: number): URLSearchParams {
  const params = new URLSearchParams({ sort: search.sort, page: String(page), limit: String(limit) });
  const text = search.q.trim();
  if (text) params.set('search', text);
  for (const part of ['country', 'city'] as const) if (search[part].trim()) params.set(part, search[part].trim());
  if (search.show === 'featured') params.set('featured', 'true');
  return params;
}
