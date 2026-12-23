/** The orders the agency directory offers. */

export interface AgencyRow {
  id: string;
  name: string;
  agents: number;
  years: number;
  properties: number;
}

const SORTS = ['properties', 'agents', 'years', 'name'] as const;
type AgencySort = (typeof SORTS)[number];

export const isAgencySort = (sort: unknown): sort is AgencySort => SORTS.some((known) => known === sort);

const byName = (a: AgencyRow, b: AgencyRow) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) || a.id.localeCompare(b.id);

/** Most first; equal agencies by name, so pages never overlap. */
export function compareAgencies(sort: unknown): (a: AgencyRow, b: AgencyRow) => number {
  if (!isAgencySort(sort) || sort === 'name') return byName;
  return (a, b) => b[sort] - a[sort] || byName(a, b);
}
