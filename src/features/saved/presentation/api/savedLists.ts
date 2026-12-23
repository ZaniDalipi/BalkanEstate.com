// Both saved lists as the sign-in loads them (homes mapped by the properties
// feature, so this composition sits in presentation).
import { transformBackendProperty, type PropertyRecord } from '@/src/features/properties';
import type { Property, SavedSearch } from '@/src/shared/types';
import { getFavoriteRows, getSavedSearches } from '../../data/savedApi';

export interface SavedLists {
  savedHomes: Property[];
  savedSearches: SavedSearch[];
}

/** The signed-in user's saved homes and saved searches, read together. */
export async function loadSavedLists(): Promise<SavedLists> {
  const [rows, savedSearches] = await Promise.all([getFavoriteRows(), getSavedSearches()]);
  return { savedHomes: (rows as PropertyRecord[]).map(transformBackendProperty), savedSearches };
}
