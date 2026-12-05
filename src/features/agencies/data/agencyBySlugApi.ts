/**
 * The agency route's lookup, on its own: the route element is in the main entry,
 * so this file is too. Kept apart from agencyApi so the entry doesn't carry
 * every agency endpoint the lazy pages use.
 */
import { apiRequest } from '@/src/infrastructure/api';
import type { AgencyDetail } from '../domain/agencyTypes';

/**
 * The agency a page URL names (`country/name` or an id). null: there is no such
 * agency (404/400). Throws on network or server errors, and when the answer is
 * not the API's (no `agency` in it), so the page offers a retry.
 */
export const getAgencyBySlug = async (slug: string): Promise<AgencyDetail | null> => {
  const path = slug.split('/').map(encodeURIComponent).join('/');
  try {
    const data = await apiRequest<{ agency?: AgencyDetail | null }>(`/agencies/${path}`, { requiresAuth: true });
    if (!('agency' in data)) throw new Error('Agency request failed (unexpected response)');
    return data.agency ?? null;
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode;
    if (status === 404 || status === 400) return null;
    throw err;
  }
};
