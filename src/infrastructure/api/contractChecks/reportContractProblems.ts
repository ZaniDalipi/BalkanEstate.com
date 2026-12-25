/**
 * Development only: warns in the console about response values outside the API
 * contracts, once per endpoint, field and value, so a page that refetches does
 * not repeat itself. Loaded on demand by `checkResponseInDevelopment`.
 */
import { findContractProblems } from './findContractProblems';

const reported = new Set<string>();

/** "/properties/AbCd…?page=2" → "/properties/:id": ids and the query do not make a new warning. */
export const endpointKey = (endpoint: string): string =>
  endpoint.split('?')[0].replace(/\/[A-Za-z0-9_-]{16}(?=\/|$)/g, '/:id').replace(/\/[a-fA-F0-9]{24}(?=\/|$)/g, '/:id');

export function reportContractProblems(method: string, endpoint: string, data: unknown): number {
  const where = `${method} ${endpointKey(endpoint)}`;
  let fresh = 0;
  for (const p of findContractProblems(data)) {
    const key = `${where}|${p.kind}.${p.field}|${p.value}`;
    if (reported.has(key)) continue;
    reported.add(key);
    fresh += 1;
    console.warn(`[contract] ${where}: ${p.kind}.${p.field} is "${p.value}", which is not in ${p.expected} (backend/src/contracts)`);
  }
  return fresh;
}

/** Tests only: forget what was reported. */
export const resetReported = () => reported.clear();
