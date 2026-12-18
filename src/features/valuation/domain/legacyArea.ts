/**
 * Canonical area in m² for any stored valuation. V1 records carry the area in
 * a field named `sqft`, but it has always held square metres (the form asks
 * for m² and every page prints m²), so it is read as-is, never converted.
 */
export function areaSqmOf(v: { areaSqm?: number | null; sqft?: number | null }): number | null {
  const value = v.areaSqm ?? v.sqft;
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}
