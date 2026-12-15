/**
 * Valuation history rules: identity, ordering and merging of saved valuations.
 * Pure functions; storage lives in data/valuationHistoryStore.ts.
 */
import type { PropertyValuation } from './valuation';

/** How many valuations the history keeps. */
export const MAX_HISTORY_ITEMS = 25;

/** A stable identity for de-duplication (server id if present, else a composite). */
export const valuationKey = (v: PropertyValuation): string =>
  v._id || `${v.address}|${v.city}|${v.country}|${v.sqft}|${v.estimatedValue}`;

/**
 * Put a valuation at the top (moving it if already there), stamping it with
 * `now` when it has no date.
 */
export function addToHistory(history: PropertyValuation[], valuation: PropertyValuation, now: string): PropertyValuation[] {
  const key = valuationKey(valuation);
  const stamped: PropertyValuation = { ...valuation, createdAt: valuation.createdAt || now };
  return [stamped, ...history.filter(v => valuationKey(v) !== key)];
}

/** The history without the valuation with this key. */
export const removeFromHistory = (history: PropertyValuation[], key: string): PropertyValuation[] =>
  history.filter(v => valuationKey(v) !== key);

/**
 * Merge local and server histories, de-duplicated by key and sorted newest
 * first. Server items win on conflict (they carry the canonical record).
 */
export function mergeHistories(local: PropertyValuation[], server: PropertyValuation[]): PropertyValuation[] {
  const byKey = new Map<string, PropertyValuation>();
  for (const v of local) byKey.set(valuationKey(v), v);
  for (const v of server) byKey.set(valuationKey(v), v); // server overrides
  return Array.from(byKey.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
  );
}
