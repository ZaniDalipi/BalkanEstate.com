/** Admin › City directory (names for the city/country pickers). */
import { apiRequest } from '@/src/infrastructure/api';
import type { CityDirectoryEntry } from '../domain/cityDirectory';

// Not market analytics and not a gallery panel — a lightweight list of
// (city, country) pairs an admin can pick from instead of retyping a name
// that already exists (with its inevitable typos) into a free-text field.

export type { CityDirectoryEntry } from '../domain/cityDirectory';

export const getCityDirectory = async (): Promise<{ cities: CityDirectoryEntry[] }> =>
  apiRequest('/admin/cities', { requiresAuth: true });

/**
 * Ensures a (city, country) pair exists in the directory, creating a minimal
 * stub if it doesn't. Idempotent and case-insensitive on the pair — safe to
 * call every time a form saves a city, whether or not it was already known.
 */
export const ensureCityInDirectory = async (
  entry: CityDirectoryEntry & { countryCode: string }
): Promise<{ city: CityDirectoryEntry; created: boolean }> =>
  apiRequest('/admin/cities', { method: 'POST', body: entry, requiresAuth: true });
